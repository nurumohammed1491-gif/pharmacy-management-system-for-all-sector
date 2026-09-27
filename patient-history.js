import { db } from "./firebase.js";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const table = document.getElementById("historyTable");
const searchInput = document.getElementById("historySearch");

let allRecords = [];

// NORMALIZE HELPER
function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

// REALTIME LISTENER FOR DISPENSING HISTORY
function loadHistory() {
  if (!table) return;

  onSnapshot(collection(db, "dispensing"), (snapshot) => {
    allRecords = [];

    snapshot.forEach((doc) => {
      allRecords.push({ id: doc.id, ...doc.data() });
    });

    // አዲሶቹ ከላይ እንዲመጡ በቀን መደርደር
    allRecords.sort((a, b) => {
      const dateA = String(a.date || a.createdAt || "");
      const dateB = String(b.date || b.createdAt || "");
      return dateB.localeCompare(dateA);
    });

    renderHistoryTable(allRecords);
  }, (error) => {
    console.error("Patient History error:", error);
    table.innerHTML = `
      <tr>
        <td colspan="6">
          Error loading history: ${error.message}
        </td>
      </tr>
    `;
  });
}

// RENDER TABLE ROWS
function renderHistoryTable(records) {
  if (!table) return;
  table.innerHTML = "";

  if (records.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="6">
          No dispensing history found.
        </td>
      </tr>
    `;
    return;
  }

  records.forEach((history) => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${history.patientId || "-"}</td>
      <td>${history.patientName || "-"}</td>
      <td>${history.medicineName || "-"}</td>
      <td>${history.batchNumber || history.batch || "-"}</td>
      <td>${history.quantity ?? 0}</td>
      <td>${history.date || history.createdAt || "-"}</td>
      <td>
        <button type="button" class="edit-history-btn" data-id="${history.id}">Edit</button>
        <button type="button" class="delete-history-btn" data-id="${history.id}">Delete</button>
      </td>
    `;

    table.appendChild(row);
  });
}

// EDIT HISTORY RECORD
async function editHistoryRecord(id) {
  const record = allRecords.find((item) => item.id === id);

  if (!record) {
    alert("Record not found.");
    return;
  }

  const patientName = prompt("Patient Name:", record.patientName || "");
  if (patientName === null) return;

  const medicineName = prompt("Medicine Name:", record.medicineName || "");
  if (medicineName === null) return;

  const batchNumber = prompt(
    "Batch Number:",
    record.batchNumber || record.batch || ""
  );
  if (batchNumber === null) return;

  const quantityValue = prompt(
    "Quantity:",
    String(record.quantity ?? "")
  );
  if (quantityValue === null) return;

  const quantity = Number(quantityValue);

  if (!Number.isFinite(quantity) || quantity < 0) {
    alert("Invalid quantity.");
    return;
  }

  const date = prompt(
    "Date (YYYY-MM-DD):",
    record.date || ""
  );
  if (date === null) return;

  try {
    await updateDoc(doc(db, "dispensing", id), {
      patientName: patientName.trim(),
      medicineName: medicineName.trim(),
      batchNumber: batchNumber.trim(),
      quantity: quantity,
      date: date.trim()
    });

    alert("Record updated successfully.");
  } catch (error) {
    console.error("Edit history error:", error);
    alert("Error updating record: " + error.message);
  }
}

// DELETE HISTORY RECORD
async function deleteHistoryRecord(id) {
  const record = allRecords.find((item) => item.id === id);

  if (!record) {
    alert("Record not found.");
    return;
  }

  const confirmed = confirm(
    "Delete this dispensing history record?\n\n" +
    "Patient: " + (record.patientName || "-") + "\n" +
    "Medicine: " + (record.medicineName || "-")
  );

  if (!confirmed) return;

  try {
    await deleteDoc(doc(db, "dispensing", id));
    alert("Record deleted successfully.");
  } catch (error) {
    console.error("Delete history error:", error);
    alert("Error deleting record: " + error.message);
  }
}

// ACTION BUTTON EVENTS
if (table) {
  table.addEventListener("click", (event) => {
    const editButton = event.target.closest(".edit-history-btn");
    const deleteButton = event.target.closest(".delete-history-btn");

    if (editButton) {
      editHistoryRecord(editButton.dataset.id);
      return;
    }

    if (deleteButton) {
      deleteHistoryRecord(deleteButton.dataset.id);
    }
  });
}

// SEARCH FILTER FUNCTION
function filterHistory() {
  if (!searchInput) return;

  const query = normalize(searchInput.value);

  const filtered = allRecords.filter((record) => {
    const pId = normalize(record.patientId);
    const pName = normalize(record.patientName);
    const mName = normalize(record.medicineName);
    const batch = normalize(record.batchNumber || record.batch);

    return (
      pId.includes(query) ||
      pName.includes(query) ||
      mName.includes(query) ||
      batch.includes(query)
    );
  });

  renderHistoryTable(filtered);
}

// ATTACH SEARCH EVENT
if (searchInput) {
  searchInput.addEventListener("input", filterHistory);
}

// INITIALIZE
loadHistory();

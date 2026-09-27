import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

import { db } from "./firebase.js";

const form = document.getElementById("expiredForm");
const nameInput = document.getElementById("expiredMedicineName");
const batchInput = document.getElementById("expiredBatch");
const dateInput = document.getElementById("expiredDate");
const qtyInput = document.getElementById("expiredQty");
const unitInput = document.getElementById("expiredUnit");
const unitPriceInput = document.getElementById("expiredUnitPrice");
const totalInput = document.getElementById("expiredTotalValue");
const remarkInput = document.getElementById("expiredRemark");
const idInput = document.getElementById("expiredId");

const tableBody = document.getElementById("expiredTableBody");
const searchInput = document.getElementById("expiredSearch");
const statusEl = document.getElementById("expiredStatus");

const countEl = document.getElementById("expiredMedicineCount");
const qtyEl = document.getElementById("expiredQuantity");
const valueEl = document.getElementById("expiredValue");

let expiredList = [];

function calculateTotal() {
  const qty = Number(qtyInput.value) || 0;
  const price = Number(unitPriceInput.value) || 0;
  totalInput.value = (qty * price).toFixed(2);
}

qtyInput.addEventListener("input", calculateTotal);
unitPriceInput.addEventListener("input", calculateTotal);

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function render() {
  const term = searchInput.value.trim().toLowerCase();

  const filtered = expiredList.filter(item =>
    `${item.medicineName} ${item.batchNumber} ${item.remark}`
      .toLowerCase()
      .includes(term)
  );

  tableBody.innerHTML = filtered.map(item => `
    <tr>
      <td>${escapeHtml(item.medicineName)}</td>
      <td>${escapeHtml(item.batchNumber)}</td>
      <td>${escapeHtml(item.expiryDate)}</td>
      <td>${Number(item.quantity || 0)}</td>
      <td>${escapeHtml(item.unit)}</td>
      <td>${Number(item.unitPrice || 0).toFixed(2)}</td>
      <td>${Number(item.totalValue || 0).toFixed(2)}</td>
      <td>${escapeHtml(item.remark)}</td>
      <td>${escapeHtml(item.registeredDate || "")}</td>
      <td>
        <button onclick="editExpired('${item.id}')">Edit</button>
        <button onclick="deleteExpired('${item.id}')">Delete</button>
      </td>
    </tr>
  `).join("");

  countEl.textContent = expiredList.length;

  const totalQty = expiredList.reduce(
    (sum, item) => sum + Number(item.quantity || 0), 0
  );

  const totalValue = expiredList.reduce(
    (sum, item) => sum + Number(item.totalValue || 0), 0
  );

  qtyEl.textContent = totalQty;
  valueEl.textContent = totalValue.toFixed(2);
}

onSnapshot(
  collection(db, "expiredMedicines"),
  snapshot => {
    expiredList = snapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    }));

    expiredList.sort((a, b) =>
      String(b.expiryDate || "").localeCompare(String(a.expiryDate || ""))
    );

    statusEl.textContent =
      navigator.onLine
        ? "Connected — data synced."
        : "Offline — changes will sync when internet returns.";

    render();
  },
  error => {
    console.error(error);
    statusEl.textContent =
      "Could not load expired medicine records.";
  }
);

form.addEventListener("submit", async event => {
  event.preventDefault();

  calculateTotal();

  const data = {
    medicineName: nameInput.value.trim(),
    batchNumber: batchInput.value.trim(),
    expiryDate: dateInput.value,
    quantity: Number(qtyInput.value) || 0,
    unit: unitInput.value.trim(),
    unitPrice: Number(unitPriceInput.value) || 0,
    totalValue: Number(totalInput.value) || 0,
    remark: remarkInput.value.trim(),
    status: "Expired",
    updatedAt: serverTimestamp()
  };

  try {
    if (idInput.value) {
      await updateDoc(
        doc(db, "expiredMedicines", idInput.value),
        data
      );
      statusEl.textContent = "Expired medicine updated successfully.";
    } else {
      await addDoc(collection(db, "expiredMedicines"), {
        ...data,
        registeredDate: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp()
      });
      statusEl.textContent = "Expired medicine saved successfully.";
    }

    form.reset();
    idInput.value = "";
    totalInput.value = "";
  } catch (error) {
    console.error(error);
    statusEl.textContent =
      "Save failed. The record may be queued offline.";
  }
});

window.editExpired = function(id) {
  const item = expiredList.find(x => x.id === id);
  if (!item) return;

  idInput.value = item.id;
  nameInput.value = item.medicineName || "";
  batchInput.value = item.batchNumber || "";
  dateInput.value = item.expiryDate || "";
  qtyInput.value = item.quantity ?? "";
  unitInput.value = item.unit || "";
  unitPriceInput.value = item.unitPrice ?? "";
  totalInput.value = Number(item.totalValue || 0).toFixed(2);
  remarkInput.value = item.remark || "";

  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.deleteExpired = async function(id) {
  if (!confirm("Delete this expired medicine record?")) return;

  try {
    await deleteDoc(doc(db, "expiredMedicines", id));
    statusEl.textContent = "Record deleted.";
  } catch (error) {
    console.error(error);
    statusEl.textContent = "Delete failed.";
  }
};

document.getElementById("cancelExpiredBtn").addEventListener("click", () => {
  form.reset();
  idInput.value = "";
  totalInput.value = "";
});

searchInput.addEventListener("input", render);

document.getElementById("exportExpiredBtn").addEventListener("click", () => {
  if (!expiredList.length) {
    alert("There is no expired medicine data to export.");
    return;
  }

  const rows = expiredList.map(item => ({
    "Medicine Name": item.medicineName || "",
    "Batch No.": item.batchNumber || "",
    "Expiry Date": item.expiryDate || "",
    "Quantity": item.quantity || 0,
    "Unit": item.unit || "",
    "Unit Price": item.unitPrice || 0,
    "Total Value": item.totalValue || 0,
    "Remark": item.remark || "",
    "Registered Date": item.registeredDate || ""
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Expired Medicines"
  );

  XLSX.writeFile(
    workbook,
    "expired-medicines-report.xlsx"
  );
});

document.getElementById("printExpiredBtn").addEventListener("click", () => {
  window.print();
});

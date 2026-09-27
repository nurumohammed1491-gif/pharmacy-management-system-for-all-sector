console.log("PATIENT-CARD.JS STARTED");
import { db } from "./firebase.js";
import {
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// ELEMENTS
const patientTable = document.getElementById("patientCardBody");
const dispensingTable = document.getElementById("dispensingHistoryBody");
const patientSearch = document.getElementById("patientSearch");

// SUMMARY ELEMENTS
const summaryPatientId = document.getElementById("summaryPatientId");
const summaryCardNumber = document.getElementById("summaryCardNumber");
const summaryPatientName = document.getElementById("summaryPatientName");
const summaryPhone = document.getElementById("summaryPhone");
const summaryTotalMedicines = document.getElementById("summaryTotalMedicines");
const summaryTotalQuantity = document.getElementById("summaryTotalQuantity");
const summaryLastDate = document.getElementById("summaryLastDate");

// DATA STORES
let patients = [];
let dispensingRecords = [];

// CURRENT SELECTION STATE
let activeSelectedPatientId = null;

// NORMALIZE HELPERS
function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function formatDate(value) {
  if (!value) return "-";
  if (typeof value === "object" && typeof value.toDate === "function") {
    const d = value.toDate();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  return String(value).substring(0, 10);
}

// SMS LAUNCHER FUNCTION
function triggerSMS(phone, patientName, lastDate) {
  if (!phone || phone === "-") {
    alert("የታካሚው ስልክ ቁጥር አልተገኘም!");
    return;
  }

  const cleanLastDate =
    lastDate && lastDate !== "-"
      ? lastDate
      : "መረጃ የለም";

  const message = encodeURIComponent(
    `ሰላም ${patientName}፣ ` +
    `የመጨረሻ መድኃኒት የወሰዱበት ቀን፦ ${cleanLastDate}። ` +
    `እባክዎ የቀጠሮ ጊዜዎን ያረጋግጡና ወደ ጤና ጣቢያው ይምጡ።`
  );

  window.open(
    `sms:${phone}?body=${message}`,
    "_self"
  );
}

// CHECK URL PARAMETER
function getUrlPatientId() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id") || params.get("patientId");
}

// REALTIME LISTENERS FOR DATA
function listenData() {
  const initialUrlId = getUrlPatientId();
  if (initialUrlId) {
    activeSelectedPatientId = initialUrlId;
  }

  // Patients Listener with LocalStorage Cache
  onSnapshot(collection(db, "patients"), (snapshot) => {
    patients = [];
    snapshot.forEach((docSnap) => {
      patients.push({ id: docSnap.id, ...docSnap.data() });
    });
    localStorage.setItem("cached_patients", JSON.stringify(patients));
    displayPatients(patientSearch ? patientSearch.value : "");
    refreshSelectedHistory();
  }, (error) => {
    console.warn("Firebase Patients Error. Falling back to cache:", error);
    const cached = localStorage.getItem("cached_patients");
    if (cached) {
      patients = JSON.parse(cached);
      displayPatients(patientSearch ? patientSearch.value : "");
      refreshSelectedHistory();
    } else if (patientTable) {
      patientTable.innerHTML = `<tr><td colspan="5" style="color:red;">Error loading patients: ${error.message}</td></tr>`;
    }
  });

  // Dispensing Listener with LocalStorage Cache
  onSnapshot(collection(db, "dispensing"), (snapshot) => {
    dispensingRecords = [];
    snapshot.forEach((docSnap) => {
      dispensingRecords.push({ id: docSnap.id, ...docSnap.data() });
    });
    localStorage.setItem("cached_dispensing", JSON.stringify(dispensingRecords));
    refreshSelectedHistory();
  }, (error) => {
    console.warn("Firebase Dispensing Error. Falling back to cache:", error);
    const cached = localStorage.getItem("cached_dispensing");
    if (cached) {
      dispensingRecords = JSON.parse(cached);
      refreshSelectedHistory();
    }
  });
}

// REFRESH HISTORY FOR SELECTED PATIENT
function refreshSelectedHistory() {
  if (!activeSelectedPatientId) return;

  const selected = patients.find(
    p => normalize(p.patientId) === normalize(activeSelectedPatientId) ||
         normalize(p.cardNumber) === normalize(activeSelectedPatientId) ||
         p.id === activeSelectedPatientId
  );

  if (selected) {
    document.body.classList.add("patient-selected");
    showPatientHistory(
      selected.patientId || "",
      selected.name || selected.patientName || "",
      selected.cardNumber || "",
      selected.phone || ""
    );
  }
}

// DISPLAY PATIENTS LIST
function displayPatients(searchValue = "") {
  if (!patientTable) return;
  patientTable.innerHTML = "";

  const search = normalize(searchValue);
  const filteredPatients = patients.filter((patient) => {
    const patientId = normalize(patient.patientId);
    const cardNumber = normalize(patient.cardNumber);
    const name = normalize(patient.name || patient.patientName);

    return (
      patientId.includes(search) ||
      cardNumber.includes(search) ||
      name.includes(search)
    );
  });

  if (filteredPatients.length === 0) {
    patientTable.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:15px;">ምንም ታካሚ አልተገኘም።</td></tr>`;
    return;
  }

  filteredPatients.forEach((patient) => {
    const patientId = patient.patientId || "-";
    const cardNumber = patient.cardNumber || "-";
    const patientName = patient.name || patient.patientName || "-";
    const phone = patient.phone || "-";
    const service = patient.service || "Pharmacy";
    const date = formatDate(patient.date || patient.appointmentDate || patient.createdAt);

    const row = document.createElement("tr");
    const isSelected = activeSelectedPatientId && (
      normalize(patientId) === normalize(activeSelectedPatientId) ||
      normalize(cardNumber) === normalize(activeSelectedPatientId) ||
      patient.id === activeSelectedPatientId
    );

    if (isSelected) {
      row.classList.add("selected-patient");
      document.body.classList.add("patient-selected");
    }

    row.innerHTML = `
      <td>${patientId}</td>
      <td>${patientName}</td>
      <td>${service}</td>
      <td>${phone}</td>
      <td>${date}</td>
    `;
    row.style.cursor = "pointer";

    row.addEventListener("click", () => {
      document.querySelectorAll("#patientCardBody tr").forEach((r) => {
        r.classList.remove("selected-patient");
      });
      row.classList.add("selected-patient");
      document.body.classList.add("patient-selected");

      activeSelectedPatientId = patientId !== "-" ? patientId : patient.id;

      showPatientHistory(
        patientId,
        patientName,
        cardNumber,
        phone
      );
    });

    patientTable.appendChild(row);
  });
}

// SEARCH LISTENER
if (patientSearch) {
  patientSearch.addEventListener("input", () => {
    displayPatients(patientSearch.value);
  });
}

// SHOW SELECTED PATIENT HISTORY & SUMMARY
function showPatientHistory(patientId, patientName, cardNumber, phone) {
  if (!dispensingTable) return;
  dispensingTable.innerHTML = "";

  if (summaryPatientId) summaryPatientId.textContent = patientId || "-";
  if (summaryCardNumber) summaryCardNumber.textContent = cardNumber || "-";
  if (summaryPatientName) summaryPatientName.textContent = patientName || "-";

  // Phone Summary + SMS Button (with no-print class)
  if (summaryPhone) {
    summaryPhone.innerHTML = `
      ${phone || "-"}
      ${phone && phone !== "-" ? `<button id="sendSmsBtn" class="no-print" style="margin-left:10px; padding:3px 10px; cursor:pointer; background:#28a745; color:white; border:none; border-radius:4px; font-size:12px;">📱 SMS ላክ</button>` : ""}
    `;

    const smsBtn = document.getElementById("sendSmsBtn");
    if (smsBtn) {
      smsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        triggerSMS(phone, patientName, summaryLastDate ? summaryLastDate.textContent : "");
      });
    }
  }

  const currentPatientId = normalize(patientId);
  const currentCardNumber = normalize(cardNumber);
  const currentPatientName = normalize(patientName);

  const history = dispensingRecords.filter((record) => {
    const recordPatientId = normalize(record.patientId);
    const recordCardNumber = normalize(record.patientCardNumber || record.cardNumber);
    const recordPatientName = normalize(record.patientName);

    if (currentPatientId && recordPatientId && recordPatientId === currentPatientId) {
      return true;
    }
    if (currentCardNumber && recordCardNumber && recordCardNumber === currentCardNumber) {
      return true;
    }
    if (!recordPatientId && !recordCardNumber && currentPatientName && recordPatientName === currentPatientName) {
      return true;
    }
    return false;
  });

  const totalQuantity = history.reduce((total, record) => total + (Number(record.quantity) || 0), 0);
  const medicineSet = new Set(
    history.map((record) => normalize(record.medicineName)).filter((med) => med !== "")
  );

  let lastDate = "-";
  if (history.length > 0) {
    const sortedHistory = [...history].sort((a, b) => {
      const dateA = formatDate(a.date || a.createdAt);
      const dateB = formatDate(b.date || b.createdAt);
      return dateB.localeCompare(dateA);
    });
    lastDate = formatDate(sortedHistory[0].date || sortedHistory[0].createdAt);
  }

  if (summaryTotalMedicines) summaryTotalMedicines.textContent = medicineSet.size;
  if (summaryTotalQuantity) summaryTotalQuantity.textContent = totalQuantity;
  if (summaryLastDate) summaryLastDate.textContent = lastDate;

  if (history.length === 0) {
    dispensingTable.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:15px;">
          ለ <strong>${patientName}</strong> የተሰጠ መድኃኒት ታሪክ አልተገኘም።<br><br>
          Patient ID: <strong>${patientId}</strong> | Card Number: <strong>${cardNumber}</strong>
        </td>
      </tr>
    `;
    return;
  }

  history.forEach((record) => {
    const row = document.createElement("tr");
    const recDate = formatDate(record.date || record.createdAt);
    row.innerHTML = `
      <td>${record.patientId || patientId || "-"}</td>
      <td>${record.patientName || patientName || "-"}</td>
      <td>${record.service || record.serviceType || "Pharmacy"}</td>
      <td>${record.medicineName || "-"}</td>
      <td>${record.batchNumber || record.batch || "-"}</td>
      <td>${record.quantity ?? 0}</td>
      <td>${recDate}</td>
    `;
    dispensingTable.appendChild(row);
  });
}

// START LISTENING
listenData();

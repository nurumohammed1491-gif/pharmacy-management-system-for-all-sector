console.log("REPORT.JS STARTED");

import { db } from "./firebase.js";
import {
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// DATA STORES
let medicines = [];
let patients = [];
let dispensingRecords = [];

// DATE FORMATTER HELPER
function formatDate(value) {
  if (!value) return "-";
  
  if (typeof value === "object" && typeof value.toDate === "function") {
    const d = value.toDate();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }
  if (text.includes("T")) {
    return text.substring(0, 10);
  }

  const parsed = new Date(text);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const day = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  return text;
}

// GENERATE REPORT
function generateReport() {
  console.log("GENERATING REPORT...");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let totalStock = 0;
  let expired = 0;
  let expiringSoon = 0;

  // STOCK TABLE
  const stockTable = document.getElementById("reportStock");
  if (stockTable) stockTable.innerHTML = "";

  medicines.forEach((medicine) => {
    const name = String(medicine.name || medicine.medicineName || "-").trim();
    const batch = String(medicine.batch || medicine.batchNumber || "-").trim();
    const quantity = Number(medicine.quantity) || 0;
    const unit = String(medicine.unit || "Pcs").trim();
    const expiry = String(medicine.expiry || medicine.expiryDate || "").trim();

    totalStock += quantity;

    let status = "🟢 Good";
    if (expiry) {
      const expiryDate = new Date(expiry);
      if (!isNaN(expiryDate.getTime())) {
        expiryDate.setHours(0, 0, 0, 0);
        const days = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        if (days < 0) {
          expired++;
          status = "🔴 Expired";
        } else if (days <= 90) {
          expiringSoon++;
          status = "🔴 Expiring Soon";
        } else if (days <= 180) {
          status = "🟠 Warning";
        }
      }
    }

    if (stockTable) {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${name}</td>
        <td>${batch}</td>
        <td>${quantity}</td>
        <td>${unit}</td>
        <td>${expiry ? formatDate(expiry) : "-"}</td>
        <td>${status}</td>
      `;
      stockTable.appendChild(row);
    }
  });

  // SUMMARY CARDS
  const reportMedicines = document.getElementById("reportMedicines");
  if (reportMedicines) reportMedicines.textContent = medicines.length;

  const reportPatients = document.getElementById("reportPatients");
  if (reportPatients) reportPatients.textContent = patients.length;

  const reportStockTotal = document.getElementById("reportStockTotal");
  if (reportStockTotal) reportStockTotal.textContent = totalStock;

  const reportExpired = document.getElementById("reportExpired");
  if (reportExpired) reportExpired.textContent = expired;

  const reportExpiringSoon = document.getElementById("reportExpiringSoon");
  if (reportExpiringSoon) reportExpiringSoon.textContent = expiringSoon;

  // DATE FILTER FOR DISPENSING
  const startDate = document.getElementById("startDate")?.value || "";
  const endDate = document.getElementById("endDate")?.value || "";

  const filteredRecords = dispensingRecords.filter((record) => {
    const recordDate = formatDate(record.date || record.createdAt);
    if (startDate && recordDate !== "-" && recordDate < startDate) return false;
    if (endDate && recordDate !== "-" && recordDate > endDate) return false;
    return true;
  });

  // DISPENSING TABLE
  const dispensingTable = document.getElementById("reportDispensingList");
  if (dispensingTable) {
    dispensingTable.innerHTML = "";
    if (filteredRecords.length === 0) {
      dispensingTable.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center; padding:15px;">
            ምንም የተሰጠ መድኃኒት አልተገኘም።
          </td>
        </tr>
      `;
    } else {
      filteredRecords
        .sort((a, b) => formatDate(b.date || b.createdAt).localeCompare(formatDate(a.date || a.createdAt)))
        .forEach((record) => {
          const row = document.createElement("tr");
          row.innerHTML = `
            <td>${record.patientId || "-"}</td>
            <td>${record.patientCardNumber || record.cardNumber || "-"}</td>
            <td>${record.patientName || "-"}</td>
            <td>${record.service || record.serviceType || "-"}</td>
            <td>${record.medicineName || "-"}</td>
            <td>${record.batchNumber || record.batch || "-"}</td>
            <td>${Number(record.quantity) || 0}</td>
            <td>${formatDate(record.date || record.createdAt)}</td>
          `;
          dispensingTable.appendChild(row);
        });
    }
  }

  const reportDispensing = document.getElementById("reportDispensing");
  if (reportDispensing) reportDispensing.textContent = filteredRecords.length;
}

// REALTIME LISTENERS
function setupRealtimeListeners() {
  onSnapshot(collection(db, "medicines"), (snapshot) => {
    medicines = [];
    snapshot.forEach((docSnap) => {
      medicines.push({ id: docSnap.id, ...docSnap.data() });
    });
    generateReport();
  }, (err) => console.error("Report medicines snapshot error:", err));

  onSnapshot(collection(db, "patients"), (snapshot) => {
    patients = [];
    snapshot.forEach((docSnap) => patients.push({ id: docSnap.id, ...docSnap.data() }));
    generateReport();
  }, (err) => console.error("Report patients snapshot error:", err));

  onSnapshot(collection(db, "dispensing"), (snapshot) => {
    dispensingRecords = [];
    snapshot.forEach((docSnap) => dispensingRecords.push({ id: docSnap.id, ...docSnap.data() }));
    generateReport();
  }, (err) => console.error("Report dispensing snapshot error:", err));
}

// FILTER BUTTON
const filterBtn = document.getElementById("filterBtn");
if (filterBtn) filterBtn.addEventListener("click", generateReport);

// PRINT BUTTON
const printBtn = document.getElementById("printBtn");
if (printBtn) {
  printBtn.addEventListener("click", () => window.print());
}

// EXPORT EXCEL (DISPENSING & STOCK)
const exportExcelBtn = document.getElementById("exportExcelBtn");
if (exportExcelBtn) {
  exportExcelBtn.addEventListener("click", () => {
    if (typeof XLSX === "undefined") {
      alert("የ Excel ቤተ-መጽሐፍት (SheetJS Library) አልተጫነም።");
      return;
    }

    const startDate = document.getElementById("startDate")?.value || "";
    const endDate = document.getElementById("endDate")?.value || "";

    const rows = dispensingRecords
      .filter((record) => {
        const date = formatDate(record.date || record.createdAt);
        if (startDate && date !== "-" && date < startDate) return false;
        if (endDate && date !== "-" && date > endDate) return false;
        return true;
      })
      .map((record) => ({
        "Patient ID": record.patientId || "",
        "Card Number": record.patientCardNumber || record.cardNumber || "",
        "Patient Name": record.patientName || "",
        "Service": record.service || record.serviceType || "",
        "Medicine": record.medicineName || "",
        "Batch Number": record.batchNumber || record.batch || "",
        "Quantity": Number(record.quantity) || 0,
        "Date": formatDate(record.date || record.createdAt)
      }));

    if (rows.length === 0) {
      alert("ለማውጣት የተዘጋጀ ምንም የመድኃኒት ስርጭት መረጃ አልተገኘም።");
      return;
    }

    const workbook = XLSX.utils.book_new();
    const dispensingSheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, dispensingSheet, "Dispensing Report");

    // Optional: Add Stock Sheet
    if (medicines.length > 0) {
      const stockRows = medicines.map((m) => ({
        "Medicine Name": m.name || m.medicineName || "",
        "Batch": m.batch || m.batchNumber || "",
        "Quantity": Number(m.quantity) || 0,
        "Expiry Date": formatDate(m.expiry || m.expiryDate)
      }));
      const stockSheet = XLSX.utils.json_to_sheet(stockRows);
      XLSX.utils.book_append_sheet(workbook, stockSheet, "Stock Inventory");
    }

    XLSX.writeFile(workbook, "Pharmacy_Comprehensive_Report.xlsx");
  });
}

// START
setupRealtimeListeners();

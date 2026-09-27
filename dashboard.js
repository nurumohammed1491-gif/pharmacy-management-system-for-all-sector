console.log("DASHBOARD.JS STARTED");
import { db } from "./firebase.js";
import {
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// CHART INSTANCES
let stockChartInstance = null;
let expiryChartInstance = null;

// DATE PARSER HELPER
function parseDate(value) {
  if (!value) return null;
  if (typeof value === "object" && typeof value.toDate === "function") {
    return value.toDate();
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function formatDateStr(value) {
  const d = parseDate(value);
  if (!d) return String(value || "-");
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// =========================
// REALTIME DASHBOARD LISTENERS
// =========================
function initDashboard() {
  // 1. MEDICINES LISTENER
  onSnapshot(collection(db, "medicines"), (snapshot) => {
    let totalMedicines = snapshot.size;
    let totalStock = 0;
    let expired = 0;
    let expiringSoon = 0;
    let lowStock = 0;
    let goodStock = 0;

    const labels = [];
    const quantities = [];

    const medicineTable = document.getElementById("medicineTable");
    if (medicineTable) medicineTable.innerHTML = "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    snapshot.forEach((doc) => {
      const medicine = doc.data();
      const name = medicine.name || medicine.medicineName || "Unknown";
      const batch = medicine.batch || medicine.batchNumber || "-";
      const quantity = Number(medicine.quantity) || 0;
      const expiryRaw = medicine.expiry || medicine.expiryDate || "";

      totalStock += quantity;
      labels.push(name);
      quantities.push(quantity);

      // LOW STOCK COUNTER
      if (quantity > 0 && quantity <= 10) {
        lowStock++;
      }

      // EXPIRY CALCULATIONS
      let status = "Good";
      const expiryDate = parseDate(expiryRaw);
      
      if (expiryDate) {
        expiryDate.setHours(0, 0, 0, 0);
        const days = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

        if (days < 0) {
          expired++;
          status = "Expired";
        } else if (days <= 90) {
          expiringSoon++;
          status = "Expiring Soon";
        } else if (days <= 180) {
          status = "Warning";
        }
      }

      if (status === "Good") {
        goodStock++;
        if (quantity === 0) {
          status = "Out of Stock";
        } else if (quantity <= 10) {
          status = "Low Stock";
        }
      }

      // RENDER MEDICINE ROW
      if (medicineTable) {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${name}</td>
          <td>${batch}</td>
          <td>${quantity}</td>
          <td>${formatDateStr(expiryRaw)}</td>
          <td>
            <span class="medicine-status status-${status.toLowerCase().replace(/ /g, "-")}">
              ${status}
            </span>
          </td>
        `;
        medicineTable.appendChild(row);
      }
    });

    // UPDATE CARDS
    setText("totalMedicines", totalMedicines);
    setText("totalStock", totalStock);
    setText("expiredMedicines", expired);
    setText("expiringSoon", expiringSoon);
    setText("lowStock", lowStock);

    // EXPIRY WARNING TEXT
    const warning = document.getElementById("expiryWarning");
    if (warning) {
      if (expired > 0) {
        warning.textContent = `⚠️ ${expired} medicine(s) are expired.`;
        warning.style.color = "#d9534f";
      } else if (expiringSoon > 0) {
        warning.textContent = `⚠️ ${expiringSoon} medicine(s) will expire soon.`;
        warning.style.color = "#f0ad4e";
      } else {
        warning.textContent = "✅ No expiry warning.";
        warning.style.color = "#5cb85c";
      }
    }

    // UPDATE CHARTS
    renderStockChart(labels, quantities);
    renderExpiryChart(goodStock, expiringSoon, expired);
  }, (err) => console.error("Dashboard medicines error:", err));

  // 2. PATIENTS LISTENER
  onSnapshot(collection(db, "patients"), (snapshot) => {
    setText("totalPatients", snapshot.size);
    renderAppointments(snapshot);
  }, (err) => console.error("Dashboard patients error:", err));

  // 3. DISPENSING LISTENER
  onSnapshot(collection(db, "dispensing"), (snapshot) => {
    setText("totalDispensing", snapshot.size);
  }, (err) => console.error("Dashboard dispensing error:", err));
}

// HELPER TO SET TEXT
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// =========================
// RENDER APPOINTMENTS
// =========================
function renderAppointments(patientsSnapshot) {
  const table = document.getElementById("dashboardAppointmentTable");
  if (!table) return;
  table.innerHTML = "";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let count = 0;

  patientsSnapshot.forEach((patientDoc) => {
    const patient = patientDoc.data();
    if (!patient.appointmentDate) return;

    const appointmentDate = parseDate(patient.appointmentDate);
    if (!appointmentDate) return;
    
    appointmentDate.setHours(0, 0, 0, 0);

    const difference = Math.ceil((appointmentDate - today) / (1000 * 60 * 60 * 24));

    if (difference >= 0 && difference <= 7) {
      count++;
      let status = "";
      let statusClass = "";

      if (difference === 0) {
        status = "🔴 Today";
        statusClass = "status-today";
      } else if (difference === 1) {
        status = "🟠 Tomorrow";
        statusClass = "status-upcoming";
      } else {
        status = `🟢 In ${difference} days`;
        statusClass = "status-upcoming";
      }

      const phone = patient.phone || patient.phoneNumber || "";
      const name = patient.name || patient.patientName || "-";
      const patientId = patient.patientId || patientDoc.id;
      const service = patient.service || patient.serviceType || "-";
      const displayDate = formatDateStr(patient.appointmentDate);

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${name}</td>
        <td>${phone || "-"}</td>
        <td>${patientId}</td>
        <td>${service}</td>
        <td>${displayDate}</td>
        <td><span class="${statusClass}">${status}</span></td>
        <td>
          <button class="sms-button" onclick="sendAppointmentSMS('${phone}', '${name}', '${displayDate}')">
            📱 Send SMS
          </button>
        </td>
      `;
      table.appendChild(row);
    }
  });

  if (count === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:15px;">
          ለዚህ ሳምንት ምንም ቀጠሮ የለም።
        </td>
      </tr>
    `;
  }
}

// =========================
// CHARTS RENDER FUNCTIONS
// =========================
function renderStockChart(labels, quantities) {
  const stockCanvas = document.getElementById("stockChart");
  if (!stockCanvas || typeof Chart === "undefined") return;

  if (stockChartInstance) stockChartInstance.destroy();

  stockChartInstance = new Chart(stockCanvas, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [{
        label: "Medicine Stock Quantity",
        data: quantities,
        backgroundColor: "#2b5c8f"
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
}

function renderExpiryChart(good, expiringSoon, expired) {
  const expiryCanvas = document.getElementById("expiryChart");
  if (!expiryCanvas || typeof Chart === "undefined") return;

  if (expiryChartInstance) expiryChartInstance.destroy();

  expiryChartInstance = new Chart(expiryCanvas, {
    type: "doughnut",
    data: {
      labels: ["Good Condition", "Expiring Soon", "Expired"],
      datasets: [{
        data: [good, expiringSoon, expired],
        backgroundColor: ["#28a745", "#ffc107", "#dc3545"]
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: "bottom" }
      }
    }
  });
}

// =========================
// SMS FUNCTION
// =========================
window.sendAppointmentSMS = function(phone, name, appointmentDate) {
  if (!phone) {
    alert("የታካሚው ስልክ ቁጥር አልተገኘም።");
    return;
  }
  const message = `ሰላም ${name}፣ የቀጠሮ ቀንዎ ${appointmentDate} መሆኑን እናሳስባለን።`;
  const smsUri = `sms:${phone}?body=${encodeURIComponent(message)}`;
  window.open(smsUri, "_self");
};

// INITIALIZE DASHBOARD
initDashboard();

// Online / Offline Status Checker
function updateOnlineStatus() {
  const statusEl = document.getElementById("networkStatus");
  if (!statusEl) return;

  if (navigator.onLine) {
    statusEl.textContent = "🟢 Online";
    statusEl.style.color = "#2e7d32";
  } else {
    statusEl.textContent = "🔴 Offline (በስልክ ላይ እየተቀመጠ ነው)";
    statusEl.style.color = "#d32f2f";
  }
}

window.addEventListener("online", updateOnlineStatus);
window.addEventListener("offline", updateOnlineStatus);

// Initial Check
updateOnlineStatus();

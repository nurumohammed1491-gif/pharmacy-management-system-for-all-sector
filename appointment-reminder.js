import { db, auth } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

let allAppointments = [];
let currentFilter = "upcoming";
let authReady = false;

const table = document.getElementById("appointmentTable");
const countBox = document.getElementById("appointmentCount");

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function parseAppointmentDate(value) {
  if (!value) return null;

  if (typeof value?.toDate === "function") {
    const d = value.toDate();
    return isNaN(d.getTime()) ? null : d;
  }

  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }

  const d = new Date(value);

  return isNaN(d.getTime()) ? null : d;
}

function getDaysDifference(date) {
  const today = startOfDay(new Date());
  const appointment = startOfDay(date);

  return Math.round(
    (appointment - today) / 86400000
  );
}

function getStatus(days) {
  if (days < 0) {
    return {
      text: "Past",
      className: "status-past"
    };
  }

  if (days === 0) {
    return {
      text: "Today",
      className: "status-today"
    };
  }

  if (days === 1) {
    return {
      text: "Tomorrow",
      className: "status-tomorrow"
    };
  }

  return {
    text: `In ${days} days`,
    className: "status-upcoming"
  };
}

function formatDate(date) {
  return date.toLocaleDateString();
}

function renderAppointments() {
  let appointments = [...allAppointments];

  if (currentFilter === "today") {
    appointments = appointments.filter(
      item => item.days === 0
    );
  }

  if (currentFilter === "upcoming") {
    appointments = appointments.filter(
      item => item.days >= 0 && item.days <= 7
    );
  }

  appointments.sort(
    (a, b) =>
      a.appointmentDate.getTime() -
      b.appointmentDate.getTime()
  );

  countBox.textContent =
    `${appointments.length} appointment(s)`;

  if (appointments.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:20px;">
          No appointments found for the selected period.
        </td>
      </tr>
    `;
    return;
  }

  table.innerHTML = appointments.map(item => {
    const status = getStatus(item.days);

    const phone = String(item.phone || "")
      .replace(/[^\d+]/g, "");

    return `
      <tr>
        <td>${escapeHtml(item.name)}</td>

        <td>${escapeHtml(item.phone || "-")}</td>

        <td>${escapeHtml(item.patientId || "-")}</td>

        <td>${escapeHtml(item.service || "-")}</td>

        <td>${escapeHtml(item.appointmentDateText)}</td>

        <td>
          <span class="${status.className}">
            ${escapeHtml(status.text)}
          </span>
        </td>

        <td>
          ${
            phone
              ? `
                <button
                  class="sms-button"
                  onclick="sendAppointmentSMS(
                    '${encodeURIComponent(phone)}',
                    '${encodeURIComponent(item.name)}',
                    '${encodeURIComponent(item.appointmentDateText)}'
                  )"
                >
                  📱 SMS
                </button>
              `
              : `<span style="color:#999;">No phone</span>`
          }
        </td>
      </tr>
    `;
  }).join("");
}

async function loadAppointments() {
  table.innerHTML = `
    <tr>
      <td colspan="7" style="text-align:center;padding:20px;">
        ⏳ Loading appointments...
      </td>
    </tr>
  `;

  countBox.textContent = "Checking login...";

  try {
    if (!auth.currentUser) {
      throw new Error(
        "You are not logged in. Please login first."
      );
    }

    console.log(
      "Appointment: authenticated user:",
      auth.currentUser.uid
    );

    const snapshot =
      await getDocs(collection(db, "patients"));

    console.log(
      "Appointment: patients loaded:",
      snapshot.size
    );

    allAppointments = [];

    snapshot.forEach(docSnap => {
      const patient = docSnap.data();

      const rawDate =
        patient.appointmentDate ||
        patient.appointment ||
        patient.nextAppointmentDate ||
        patient.nextAppointment;

      if (!rawDate) return;

      const appointmentDate =
        parseAppointmentDate(rawDate);

      if (!appointmentDate) return;

      const days =
        getDaysDifference(appointmentDate);

      const name =
        patient.name ||
        patient.patientName ||
        patient.fullName ||
        "Unknown";

      const phone =
        patient.phone ||
        patient.phoneNumber ||
        patient.mobile ||
        "";

      const patientId =
        patient.patientId ||
        patient.cardNumber ||
        patient.patientCardNumber ||
        docSnap.id;

      const service =
        patient.service ||
        patient.department ||
        "-";

      allAppointments.push({
        id: docSnap.id,
        name,
        phone,
        patientId,
        service,
        appointmentDate,
        appointmentDateText:
          formatDate(appointmentDate),
        days
      });
    });

    console.log(
      "Appointment records found:",
      allAppointments.length
    );

    renderAppointments();

  } catch (error) {

    console.error(
      "Appointment Error:",
      error
    );

    countBox.textContent = "Error";

    table.innerHTML = `
      <tr>
        <td
          colspan="7"
          style="text-align:center;padding:25px;color:#b00020;"
        >
          ❌ Could not load appointments.<br><br>

          ${escapeHtml(
            error?.message ||
            "Unknown error"
          )}

          <br><br>

          <button
            onclick="location.href='login.html'"
            style="padding:10px 18px;"
          >
            🔐 Login
          </button>
        </td>
      </tr>
    `;
  }
}

window.sendAppointmentSMS =
function(phoneEncoded, nameEncoded, dateEncoded) {
  const phone =
    decodeURIComponent(phoneEncoded);

  const name =
    decodeURIComponent(nameEncoded);

  const appointmentDate =
    decodeURIComponent(dateEncoded);

  if (!phone) {
    alert("የታካሚው ስልክ ቁጥር አልተገኘም!");
    return;
  }

  const message =
    `ሰላም ${name}፣ ቀጣይ ቀጠሮዎ ${appointmentDate} ነው። ` +
    `እባክዎ በቀጠሮዎ ቀን ወደ ጤና ጣቢያ/ሆስፒታል ይምጡ።`;

  window.location.href =
    `sms:${phone}?body=${encodeURIComponent(message)}`;
};

document
  .getElementById("refreshAppointments")
  ?.addEventListener(
    "click",
    loadAppointments
  );

document
  .getElementById("showToday")
  ?.addEventListener(
    "click",
    () => {
      currentFilter = "today";
      renderAppointments();
    }
  );

document
  .getElementById("showUpcoming")
  ?.addEventListener(
    "click",
    () => {
      currentFilter = "upcoming";
      renderAppointments();
    }
  );

onAuthStateChanged(auth, user => {

  console.log(
    "Appointment Auth State:",
    user ? user.uid : "NOT LOGGED IN"
  );

  if (!authReady) {
    authReady = true;
  }

  if (!user) {
    countBox.textContent = "Login required";

    table.innerHTML = `
      <tr>
        <td
          colspan="7"
          style="text-align:center;padding:25px;"
        >
          🔐 Please login first to view patient appointments.
          <br><br>

          <button
            onclick="location.href='login.html'"
            style="padding:10px 18px;"
          >
            Login
          </button>
        </td>
      </tr>
    `;

    return;
  }

  loadAppointments();
});

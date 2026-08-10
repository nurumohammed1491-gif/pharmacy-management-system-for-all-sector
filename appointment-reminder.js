import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

async function loadAppointments() {

  const table =
    document.getElementById("appointmentTable");

  table.innerHTML = "";

  try {

    const snapshot =
      await getDocs(collection(db, "patients"));

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    snapshot.forEach((doc) => {

      const patient = doc.data();

      if (!patient.appointmentDate) {
        return;
      }

      const appointmentDate =
        new Date(patient.appointmentDate);

      appointmentDate.setHours(0, 0, 0, 0);

      const difference =
        Math.ceil(
          (appointmentDate - today) /
          (1000 * 60 * 60 * 24)
        );

      let status = "";

      if (difference < 0) {

        status = "❌ Passed";

      } else if (difference === 0) {

        status = "🔴 Today";

      } else if (difference <= 7) {

        status = "🟠 Soon";

      } else {

        status = "🟢 Upcoming";

      }

      const row =
        document.createElement("tr");

      row.innerHTML = `
        <td>${patient.name || ""}</td>
        <td>${patient.phone || ""}</td>
        <td>${patient.patientId || patient.cardNumber || ""}</td>
        <td>${patient.service || ""}</td>
        <td>${patient.appointmentDate}</td>
        <td>${status}</td>
      `;

      table.appendChild(row);

    });

  } catch (error) {

    console.error(
      "Appointment Error:",
      error
    );

    table.innerHTML = `
      <tr>
        <td colspan="6">
          Error loading appointments
        </td>
      </tr>
    `;

  }

}

loadAppointments();

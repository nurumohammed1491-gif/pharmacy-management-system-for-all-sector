console.log("PATIENT-LIST.JS STARTED");

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot,
  deleteDoc,
  updateDoc,
  doc,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const table = document.getElementById("patientTable");
const chronicTable = document.getElementById("chronicPatientTable");
const searchInput = document.getElementById("patientSearch");

const totalPatientsElement =
  document.getElementById("totalPatients");

const totalChronicPatientsElement =
  document.getElementById("totalChronicPatients");

let patientsList = [];

// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(value) {

  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

}

// ==========================================
// REALTIME PATIENT LIST
// ==========================================

function initPatientList() {

  onSnapshot(

    collection(db, "patients"),

    (snapshot) => {

      patientsList = [];

      snapshot.forEach((patientDoc) => {

        patientsList.push({
          id: patientDoc.id,
          ...patientDoc.data()
        });

      });

      updateSummary();

      displayPatients(patientsList);

      displayChronicPatients(patientsList);

    },

    (error) => {

      console.error(
        "Patient loading error:",
        error
      );

      if (table) {

        table.innerHTML = `
          <tr>
            <td colspan="9"
                style="color:red; text-align:center; padding:15px;">
              Failed to load patients:
              ${escapeHTML(error.message)}
            </td>
          </tr>
        `;

      }

    }

  );

}

// ==========================================
// SUMMARY
// ==========================================

function updateSummary() {

  const chronicPatients =
    patientsList.filter(
      patient =>
        patient.chronicDisease === true ||
        Boolean(
          String(
            patient.chronicDiseaseName || ""
          ).trim()
        )
    );

  if (totalPatientsElement) {
    totalPatientsElement.textContent =
      patientsList.length;
  }

  if (totalChronicPatientsElement) {
    totalChronicPatientsElement.textContent =
      chronicPatients.length;
  }

}

// ==========================================
// DISPLAY ALL PATIENTS
// ==========================================

function displayPatients(list) {

  if (!table) return;

  table.innerHTML = "";

  if (list.length === 0) {

    table.innerHTML = `
      <tr>
        <td colspan="9"
            style="text-align:center; padding:15px;">
          No patients found.
        </td>
      </tr>
    `;

    return;
  }

  list.forEach((patient) => {

    const row =
      document.createElement("tr");

    const chronicName =
      patient.chronicDiseaseName ||
      "";

    row.innerHTML = `

      <td>
        ${escapeHTML(
          patient.name ||
          patient.patientName ||
          "-"
        )}
      </td>

      <td>
        ${escapeHTML(patient.phone || "-")}
      </td>

      <td>
        ${escapeHTML(patient.patientId || "-")}
      </td>

      <td>
        ${escapeHTML(patient.cardNumber || "-")}
      </td>

      <td>
        ${escapeHTML(patient.service || "-")}
      </td>

      <td>
        ${
          chronicName
            ? `<span class="chronic-badge">
                 ${escapeHTML(chronicName)}
               </span>`
            : "-"
        }
      </td>

      <td>
        ${escapeHTML(
          patient.appointmentDate || "-"
        )}
      </td>

      <td>
        ${escapeHTML(patient.date || "-")}
      </td>

      <td>

        <button
          type="button"
          class="action-btn editPatient"
          data-id="${escapeHTML(patient.id)}">
          ✏️ Edit
        </button>

        <button
          type="button"
          class="action-btn deletePatient"
          data-id="${escapeHTML(patient.id)}">
          🗑️ Delete
        </button>

      </td>

    `;

    table.appendChild(row);

  });

  attachPatientButtons();

}

// ==========================================
// CHRONIC PATIENTS ONLY
// ==========================================

function displayChronicPatients(list) {

  if (!chronicTable) return;

  chronicTable.innerHTML = "";

  const chronicPatients =
    list.filter(
      patient =>
        patient.chronicDisease === true ||
        Boolean(
          String(
            patient.chronicDiseaseName || ""
          ).trim()
        )
    );

  if (chronicPatients.length === 0) {

    chronicTable.innerHTML = `
      <tr>
        <td colspan="7"
            style="text-align:center; padding:15px;">
          No Chronic Disease Patients
        </td>
      </tr>
    `;

    return;
  }

  chronicPatients.forEach((patient) => {

    const row =
      document.createElement("tr");

    row.innerHTML = `

      <td>
        ${escapeHTML(
          patient.name ||
          patient.patientName ||
          "-"
        )}
      </td>

      <td>
        ${escapeHTML(
          patient.patientId || "-"
        )}
      </td>

      <td>
        ${escapeHTML(
          patient.cardNumber || "-"
        )}
      </td>

      <td>
        <strong>
          ${escapeHTML(
            patient.chronicDiseaseName ||
            "Chronic Disease"
          )}
        </strong>
      </td>

      <td>
        ${escapeHTML(
          patient.phone || "-"
        )}
      </td>

      <td>
        ${escapeHTML(
          patient.service || "-"
        )}
      </td>

      <td>
        ${escapeHTML(
          patient.date || "-"
        )}
      </td>

    `;

    chronicTable.appendChild(row);

  });

}

// ==========================================
// BUTTONS
// ==========================================

function attachPatientButtons() {

  document
    .querySelectorAll(".editPatient")
    .forEach((button) => {

      button.addEventListener(
        "click",
        () => editPatient(button.dataset.id)
      );

    });

  document
    .querySelectorAll(".deletePatient")
    .forEach((button) => {

      button.addEventListener(
        "click",
        () => deletePatient(button.dataset.id)
      );

    });

}

// ==========================================
// EDIT PATIENT
// ==========================================

async function editPatient(id) {

  const patient =
    patientsList.find(
      item => item.id === id
    );

  if (!patient) {

    alert("Patient not found.");

    return;
  }

  const name = prompt(
    "Patient Name:",
    patient.name ||
    patient.patientName ||
    ""
  );

  if (name === null) return;

  const phone = prompt(
    "Phone Number:",
    patient.phone || ""
  );

  if (phone === null) return;

  const patientId = prompt(
    "Patient ID:",
    patient.patientId || ""
  );

  if (patientId === null) return;

  const cleanPatientId =
    patientId.trim().toLowerCase();

  if (!cleanPatientId) {

    alert("Patient ID cannot be empty.");

    return;
  }

  try {

    const allPatientsSnapshot =
      await getDocs(
        collection(db, "patients")
      );

    const duplicateExists =
      allPatientsSnapshot.docs.some(
        (docSnap) => {

          if (docSnap.id === id) {
            return false;
          }

          const existingId =
            String(
              docSnap.data().patientId || ""
            )
              .trim()
              .toLowerCase();

          return existingId === cleanPatientId;

        }
      );

    if (duplicateExists) {

      alert(
        "This Patient ID belongs to another patient.\n\n" +
        "ID: " + cleanPatientId
      );

      return;
    }

    const service = prompt(
      "Service Type:",
      patient.service || "Pharmacy"
    );

    if (service === null) return;

    const appointmentDate =
      prompt(
        "Appointment Date (YYYY-MM-DD):",
        patient.appointmentDate || ""
      );

    if (appointmentDate === null) return;

    const currentChronic =
      patient.chronicDisease === true ||
      Boolean(
        String(
          patient.chronicDiseaseName || ""
        ).trim()
      );

    const chronicAnswer =
      prompt(
        "Chronic Disease? Enter YES or NO:",
        currentChronic ? "YES" : "NO"
      );

    if (chronicAnswer === null) return;

    const isChronic =
      chronicAnswer.trim().toLowerCase() === "yes";

    let chronicDiseaseName = "";

    if (isChronic) {

      chronicDiseaseName =
        prompt(
          "Chronic Disease Name:",
          patient.chronicDiseaseName || ""
        )?.trim() || "";

      if (!chronicDiseaseName) {

        alert(
          "Chronic Disease ሲሆን የበሽታው ስም መሙላት አለበት።"
        );

        return;
      }

    }

    await updateDoc(
      doc(db, "patients", id),
      {

        name: name.trim(),

        patientName: name.trim(),

        phone: phone.trim(),

        patientId: cleanPatientId,

        service:
          service.trim() ||
          "Pharmacy",

        appointmentDate:
          appointmentDate.trim(),

        chronicDisease:
          isChronic,

        chronicDiseaseName:
          chronicDiseaseName

      }
    );

    alert(
      "Patient updated successfully."
    );

  } catch (error) {

    console.error(
      "Edit patient error:",
      error
    );

    alert(
      "Failed to update patient:\n" +
      error.message
    );

  }

}

// ==========================================
// DELETE
// ==========================================

async function deletePatient(id) {

  if (
    !confirm(
      "Are you sure you want to delete this patient record?"
    )
  ) {
    return;
  }

  try {

    await deleteDoc(
      doc(db, "patients", id)
    );

    alert(
      "Patient deleted successfully."
    );

  } catch (error) {

    console.error(
      "Delete patient error:",
      error
    );

    alert(
      "Failed to delete patient:\n" +
      error.message
    );

  }

}

// ==========================================
// SEARCH
// ==========================================

if (searchInput) {

  searchInput.addEventListener(
    "input",
    function () {

      const value =
        this.value
          .trim()
          .toLowerCase();

      if (!value) {

        displayPatients(
          patientsList
        );

        displayChronicPatients(
          patientsList
        );

        return;
      }

      const filtered =
        patientsList.filter(
          (patient) => {

            const name =
              String(
                patient.name ||
                patient.patientName ||
                ""
              ).toLowerCase();

            const phone =
              String(
                patient.phone || ""
              ).toLowerCase();

            const patientId =
              String(
                patient.patientId || ""
              ).toLowerCase();

            const cardNumber =
              String(
                patient.cardNumber || ""
              ).toLowerCase();

            const chronicDisease =
              String(
                patient.chronicDiseaseName ||
                ""
              ).toLowerCase();

            return (
              name.includes(value) ||
              phone.includes(value) ||
              patientId.includes(value) ||
              cardNumber.includes(value) ||
              chronicDisease.includes(value)
            );

          }
        );

      displayPatients(filtered);

      displayChronicPatients(filtered);

    }
  );

}

// ==========================================
// START
// ==========================================

initPatientList();

console.log("DISPENSING-LIST.JS STARTED");

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot,
  query,
  doc,
  writeBatch,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// ==========================================
// ELEMENTS
// ==========================================

const table =
  document.getElementById(
    "dispensingTable"
  );

const antibioticPatientTable =
  document.getElementById(
    "antibioticPatientTable"
  );

const startDateInput =
  document.getElementById(
    "startDate"
  );

const endDateInput =
  document.getElementById(
    "endDate"
  );

const serviceFilter =
  document.getElementById(
    "serviceFilter"
  );

const searchInput =
  document.getElementById(
    "dispensingSearch"
  );

const filterBtn =
  document.getElementById(
    "filterBtn"
  );

const clearBtn =
  document.getElementById(
    "clearBtn"
  );

const totalDispensingRecords =
  document.getElementById(
    "totalDispensingRecords"
  );

const antibioticPatientCount =
  document.getElementById(
    "antibioticPatientCount"
  );

const antibioticDispensingCount =
  document.getElementById(
    "antibioticDispensingCount"
  );

let dispensingRecords = [];

// ==========================================
// ANTIBIOTIC NAMES
// ==========================================

const ANTIBIOTIC_NAMES = [

  "amoxicillin",
  "amoxicillin + clavulanic acid",
  "amoxicillin + clavulanate",

  "ampicillin",
  "ampicillin + sulbactam",
  "sultamicillin",

  "benzathine benzylpenicillin",
  "benzylpenicillin",
  "procaine-benzylpenicillin",
  "phenoxymethylpenicillin",

  "cloxacillin",
  "cloxacillin sodium",

  "cefixime",
  "ceftriaxone",
  "cephalexin",
  "cefazolin",

  "azithromycin",
  "erythromycin",
  "clarithromycin",

  "gentamicin",
  "amikacin",

  "ciprofloxacin",
  "norfloxacin",

  "doxycycline",

  "metronidazole",

  "chloramphenicol",

  "clindamycin",

  "piperacillin",
  "piperacillin + tazobactam"

];

// ==========================================
// NORMALIZE
// ==========================================

function normalizeMedicineName(value) {

  return String(value || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

}

// ==========================================
// DETECT ANTIBIOTIC
// ==========================================

function isAntibioticRecord(record) {

  if (record.isAntibiotic === true) {
    return true;
  }

  const medicineName =
    normalizeMedicineName(
      record.medicineName
    );

  return ANTIBIOTIC_NAMES.some(
    antibioticName =>
      medicineName === antibioticName ||
      medicineName.includes(
        antibioticName
      )
  );

}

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
// DATE NORMALIZER
// ==========================================

function normalizeDate(value) {

  if (!value) return "";

  if (
    typeof value === "object" &&
    typeof value.toDate === "function"
  ) {

    const date =
      value.toDate();

    const year =
      date.getFullYear();

    const month =
      String(
        date.getMonth() + 1
      ).padStart(2, "0");

    const day =
      String(
        date.getDate()
      ).padStart(2, "0");

    return `${year}-${month}-${day}`;

  }

  return String(value)
    .substring(0, 10);

}

// ==========================================
// SUMMARY
// ==========================================

function updateSummary() {

  if (totalDispensingRecords) {

    totalDispensingRecords.textContent =
      dispensingRecords.length;

  }

  const antibioticRecords =
    dispensingRecords.filter(
      record =>
        isAntibioticRecord(record)
    );

  if (antibioticDispensingCount) {

    antibioticDispensingCount.textContent =
      antibioticRecords.length;

  }

  // UNIQUE PATIENTS
  const uniquePatients =
    new Set();

  antibioticRecords.forEach(
    record => {

      const patientKey =
        String(
          record.patientId ||
          record.patientCardNumber ||
          record.cardNumber ||
          record.patientName ||
          ""
        )
          .trim()
          .toLowerCase();

      if (patientKey) {
        uniquePatients.add(
          patientKey
        );
      }

    }
  );

  if (antibioticPatientCount) {

    antibioticPatientCount.textContent =
      uniquePatients.size;

  }

}

// ==========================================
// RENDER ALL DISPENSING
// ==========================================

function renderDispensing() {

  if (!table) return;

  const startDate =
    startDateInput?.value || "";

  const endDate =
    endDateInput?.value || "";

  const selectedService =
    serviceFilter?.value || "";

  const searchTerm =
    searchInput?.value
      .trim()
      .toLowerCase() || "";

  const filteredRecords =
    dispensingRecords.filter(
      (record) => {

        const recordDate =
          normalizeDate(
            record.date ||
            record.createdAt
          );

        const recordService =
          String(
            record.service ||
            record.serviceType ||
            ""
          ).trim();

        const patientName =
          String(
            record.patientName ||
            ""
          ).toLowerCase();

        const patientId =
          String(
            record.patientId ||
            ""
          ).toLowerCase();

        const cardNumber =
          String(
            record.patientCardNumber ||
            record.cardNumber ||
            ""
          ).toLowerCase();

        const medicineName =
          String(
            record.medicineName ||
            ""
          ).toLowerCase();

        if (
          selectedService &&
          recordService !==
            selectedService
        ) {
          return false;
        }

        if (
          startDate &&
          recordDate &&
          recordDate < startDate
        ) {
          return false;
        }

        if (
          endDate &&
          recordDate &&
          recordDate > endDate
        ) {
          return false;
        }

        if (searchTerm) {

          const matchesSearch =
            patientName.includes(
              searchTerm
            ) ||
            patientId.includes(
              searchTerm
            ) ||
            cardNumber.includes(
              searchTerm
            ) ||
            medicineName.includes(
              searchTerm
            );

          if (!matchesSearch) {
            return false;
          }

        }

        return true;

      }
    );

  filteredRecords.sort(
    (a, b) => {

      const dateA =
        normalizeDate(
          a.date ||
          a.createdAt
        );

      const dateB =
        normalizeDate(
          b.date ||
          b.createdAt
        );

      return dateB.localeCompare(
        dateA
      );

    }
  );

  if (filteredRecords.length === 0) {

    table.innerHTML = `
      <tr>
        <td colspan="10"
            style="text-align:center; padding:15px;">
          ምንም የተሰጠ መድኃኒት አልተገኘም።
        </td>
      </tr>
    `;

    return;
  }

  table.innerHTML = "";

  filteredRecords.forEach(
    (record) => {

      const row =
        document.createElement("tr");

      const patientId =
        record.patientId || "-";

      const cardNumber =
        record.patientCardNumber ||
        record.cardNumber ||
        "-";

      const patientName =
        record.patientName ||
        "-";

      const service =
        record.service ||
        record.serviceType ||
        "-";

      const medicineName =
        record.medicineName ||
        "-";

      const batchNumber =
        record.batchNumber ||
        "-";

      const quantity =
        Number(record.quantity) || 0;

      const date =
        normalizeDate(
          record.date ||
          record.createdAt
        ) || "-";

      const antibiotic =
        isAntibioticRecord(record);

      row.innerHTML = `

        <td>
          ${escapeHTML(patientId)}
        </td>

        <td>
          ${escapeHTML(cardNumber)}
        </td>

        <td>
          ${escapeHTML(patientName)}
        </td>

        <td>
          ${escapeHTML(service)}
        </td>

        <td>
          ${escapeHTML(medicineName)}
        </td>

        <td>
          ${escapeHTML(batchNumber)}
        </td>

        <td>
          ${quantity}
        </td>

        <td>
          ${
            antibiotic
              ? '<span class="antibiotic-badge">YES</span>'
              : "-"
          }
        </td>

        <td>
          ${escapeHTML(date)}
        </td>

        <td>

          <button
            type="button"
            class="btn-view action-btn"
            data-id="${escapeHTML(record.id)}">
            👁️ View
          </button>

          <button
            type="button"
            class="btn-delete action-btn"
            data-id="${escapeHTML(record.id)}"
            style="background-color:#dc3545;color:white;">
            🗑️ Revert
          </button>

        </td>

      `;

      table.appendChild(row);

    }
  );

  attachButtons();

}

// ==========================================
// ANTIBIOTIC PATIENT TABLE
// ==========================================

function renderAntibioticPatients() {

  if (!antibioticPatientTable) {
    return;
  }

  const antibioticRecords =
    dispensingRecords.filter(
      record =>
        isAntibioticRecord(record)
    );

  antibioticRecords.sort(
    (a, b) => {

      const dateA =
        normalizeDate(
          a.date ||
          a.createdAt
        );

      const dateB =
        normalizeDate(
          b.date ||
          b.createdAt
        );

      return dateB.localeCompare(
        dateA
      );

    }
  );

  if (antibioticRecords.length === 0) {

    antibioticPatientTable.innerHTML = `
      <tr>
        <td colspan="6"
            style="text-align:center; padding:15px;">
          No Antibiotic Patients
        </td>
      </tr>
    `;

    return;
  }

  antibioticPatientTable.innerHTML = "";

  antibioticRecords.forEach(
    (record) => {

      const row =
        document.createElement("tr");

      const patientId =
        record.patientId || "-";

      const cardNumber =
        record.patientCardNumber ||
        record.cardNumber ||
        "-";

      const patientName =
        record.patientName ||
        "-";

      const antibioticName =
        record.antibioticName ||
        record.medicineName ||
        "-";

      const quantity =
        Number(record.quantity) || 0;

      const date =
        normalizeDate(
          record.date ||
          record.createdAt
        ) || "-";

      row.innerHTML = `

        <td>
          ${escapeHTML(patientId)}
        </td>

        <td>
          ${escapeHTML(cardNumber)}
        </td>

        <td>
          ${escapeHTML(patientName)}
        </td>

        <td>
          <strong>
            ${escapeHTML(antibioticName)}
          </strong>
        </td>

        <td>
          ${quantity}
        </td>

        <td>
          ${escapeHTML(date)}
        </td>

      `;

      antibioticPatientTable.appendChild(
        row
      );

    }
  );

}

// ==========================================
// LOAD DISPENSING
// ==========================================

function loadDispensing() {

  if (!table) return;

  table.innerHTML = `
    <tr>
      <td colspan="10"
          style="text-align:center; padding:15px;">
        መረጃ እየተጫነ ነው...
      </td>
    </tr>
  `;

  try {

    const q =
      query(
        collection(
          db,
          "dispensing"
        )
      );

    onSnapshot(

      q,

      (snapshot) => {

        dispensingRecords = [];

        snapshot.forEach(
          (dispensingDoc) => {

            dispensingRecords.push({

              id:
                dispensingDoc.id,

              ...dispensingDoc.data()

            });

          }
        );

        updateSummary();

        renderDispensing();

        renderAntibioticPatients();

      },

      (error) => {

        console.error(
          "DISPENSING LOAD ERROR:",
          error
        );

        table.innerHTML = `
          <tr>
            <td colspan="10"
                style="color:red;text-align:center;">
              ❌ መረጃውን ማምጣት አልተቻለም:
              ${escapeHTML(error.message)}
            </td>
          </tr>
        `;

      }

    );

  } catch (error) {

    console.error(
      "INIT ERROR:",
      error
    );

  }

}

// ==========================================
// BUTTONS
// ==========================================

function attachButtons() {

  document
    .querySelectorAll(".btn-view")
    .forEach((btn) => {

      btn.addEventListener(
        "click",
        () =>
          viewDispensing(
            btn.dataset.id
          )
      );

    });

  document
    .querySelectorAll(".btn-delete")
    .forEach((btn) => {

      btn.addEventListener(
        "click",
        () =>
          deleteAndRestockDispensing(
            btn.dataset.id
          )
      );

    });

}

// ==========================================
// FILTER
// ==========================================

if (filterBtn) {

  filterBtn.addEventListener(
    "click",
    () => {

      const startDate =
        startDateInput?.value || "";

      const endDate =
        endDateInput?.value || "";

      if (
        startDate &&
        endDate &&
        startDate > endDate
      ) {

        alert(
          "የመጀመሪያው ቀን ከመጨረሻው ቀን መብለጥ አይችልም።"
        );

        return;
      }

      renderDispensing();

    }
  );

}

// ==========================================
// SEARCH
// ==========================================

if (searchInput) {

  searchInput.addEventListener(
    "input",
    () => {
      renderDispensing();
    }
  );

}

// ==========================================
// CLEAR
// ==========================================

if (clearBtn) {

  clearBtn.addEventListener(
    "click",
    () => {

      if (startDateInput) {
        startDateInput.value = "";
      }

      if (endDateInput) {
        endDateInput.value = "";
      }

      if (serviceFilter) {
        serviceFilter.value = "";
      }

      if (searchInput) {
        searchInput.value = "";
      }

      renderDispensing();

    }
  );

}

// ==========================================
// VIEW
// ==========================================

function viewDispensing(id) {

  const record =
    dispensingRecords.find(
      item =>
        item.id === id
    );

  if (!record) return;

  const antibiotic =
    isAntibioticRecord(record);

  alert(

    "📋 የታካሚ መረጃ:\n" +

    "▪ Patient ID: " +
    (record.patientId || "-") +
    "\n" +

    "▪ Card Number: " +
    (
      record.patientCardNumber ||
      record.cardNumber ||
      "-"
    ) +
    "\n" +

    "▪ Name: " +
    (record.patientName || "-") +
    "\n\n" +

    "💊 የመድኃኒት መረጃ:\n" +

    "▪ Medicine: " +
    (record.medicineName || "-") +
    "\n" +

    "▪ Batch: " +
    (record.batchNumber || "-") +
    "\n" +

    "▪ Quantity: " +
    (record.quantity || 0) +
    "\n" +

    "▪ Antibiotic: " +
    (antibiotic ? "YES" : "NO") +
    "\n" +

    "▪ Service: " +
    (
      record.service ||
      record.serviceType ||
      "-"
    ) +
    "\n" +

    "▪ Date: " +
    normalizeDate(
      record.date ||
      record.createdAt
    )

  );

}

// ==========================================
// REVERT
// ==========================================

async function deleteAndRestockDispensing(id) {

  const record =
    dispensingRecords.find(
      item =>
        item.id === id
    );

  if (!record) return;

  const confirmMsg =

    `ይህን የታደለ መድኃኒት መዝገብ መሰረዝ ይፈልጋሉ?\n\n` +

    `መድኃኒት: ${record.medicineName}\n` +

    `ብዛት: ${record.quantity}\n\n` +

    `ማስታወሻ: የተሰጠው ብዛት ወደ ስቶክ ተመልሶ ይደመራል።`;

  if (!confirm(confirmMsg)) {
    return;
  }

  try {

    const batch =
      writeBatch(db);

    // DELETE RECORD

    const dispenseRef =
      doc(
        db,
        "dispensing",
        id
      );

    batch.delete(
      dispenseRef
    );

    // RESTOCK

    if (record.medicineId) {

      const medRef =
        doc(
          db,
          "medicines",
          record.medicineId
        );

      const medSnap =
        await getDoc(
          medRef
        );

      if (medSnap.exists()) {

        const currentQty =
          Number(
            medSnap.data().quantity
          ) || 0;

        const restoredQty =
          currentQty +
          Number(
            record.quantity || 0
          );

        batch.update(
          medRef,
          {
            quantity:
              restoredQty
          }
        );

      }

    }

    await batch.commit();

    alert(
      "መዝገቡ ተሰርዟል፤ መድኃኒቱም ወደ ስቶክ ተመልሷል!"
    );

  } catch (error) {

    console.error(
      "Revert error:",
      error
    );

    alert(
      "ስህተት ተፈጥሯል: " +
      error.message
    );

  }

}

// ==========================================
// START
// ==========================================

loadDispensing();

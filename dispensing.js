console.log("DISPENSING.JS STARTED");

import { db } from "./firebase.js";

import {
  collection,
  getDocs,
  doc,
  updateDoc,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const dispenseForm =
  document.getElementById("dispenseForm");

const patientSelect =
  document.getElementById("patientSelect");

const medSelect =
  document.getElementById("medicineSelect");

const patientInfo =
  document.getElementById("patientInfo");

let patients = [];
let medicines = [];

// ==========================================
// ANTIBIOTIC MEDICINE NAMES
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
// NORMALIZE MEDICINE NAME
// ==========================================

function normalizeMedicineName(value) {

  return String(value || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

}

// ==========================================
// CHECK ANTIBIOTIC
// ==========================================

function detectAntibiotic(medicineName) {

  const normalized =
    normalizeMedicineName(medicineName);

  return ANTIBIOTIC_NAMES.some(
    antibioticName => {

      return (
        normalized === antibioticName ||
        normalized.includes(antibioticName)
      );

    }
  );

}

// ==========================================
// LOAD PATIENTS
// ==========================================

async function loadPatients() {

  if (!patientSelect) return;

  patientSelect.innerHTML =
    '<option value="">ታካሚ ይምረጡ...</option>';

  try {

    const snapshot =
      await getDocs(
        collection(db, "patients")
      );

    patients = [];

    snapshot.forEach((docSnap) => {

      const data =
        docSnap.data();

      patients.push({

        id: docSnap.id,

        ...data

      });

    });

    patients.sort(
      (a, b) =>
        String(
          a.name ||
          a.patientName ||
          ""
        ).localeCompare(
          String(
            b.name ||
            b.patientName ||
            ""
          )
        )
    );

    patients.forEach((patient) => {

      const option =
        document.createElement("option");

      option.value =
        patient.id;

      const name =
        patient.name ||
        patient.patientName ||
        "-";

      const patientId =
        patient.patientId ||
        "-";

      const cardNumber =
        patient.cardNumber ||
        "-";

      option.textContent =
        `${name} | ID: ${patientId} | Card: ${cardNumber}`;

      patientSelect.appendChild(option);

    });

  } catch (error) {

    console.error(
      "Error loading patients:",
      error
    );

    alert(
      "የታካሚዎችን ዝርዝር መጫን አልተቻለም።"
    );

  }

}

// ==========================================
// SELECT PATIENT
// ==========================================

if (patientSelect) {

  patientSelect.addEventListener(
    "change",
    function () {

      const selected =
        patients.find(
          p =>
            p.id ===
            patientSelect.value
        );

      if (!selected) {

        if (patientInfo) {
          patientInfo.style.display =
            "none";
        }

        return;
      }

      const name =
        selected.name ||
        selected.patientName ||
        "-";

      const patientId =
        selected.patientId ||
        "-";

      const cardNumber =
        selected.cardNumber ||
        "-";

      const chronicDisease =
        selected.chronicDiseaseName ||
        "";

      if (patientInfo) {

        patientInfo.innerHTML = `

          <strong>ታካሚ፦</strong>
          ${name}<br>

          <strong>Patient ID፦</strong>
          ${patientId}<br>

          <strong>Card Number፦</strong>
          ${cardNumber}

          ${
            chronicDisease
              ? `<br><strong>Chronic Disease፦</strong>
                 ${chronicDisease}`
              : ""
          }

        `;

        patientInfo.style.display =
          "block";

      }

    }
  );

}

// ==========================================
// LOAD MEDICINES
// ==========================================

async function loadMedicines() {

  if (!medSelect) return;

  medSelect.innerHTML =
    '<option value="">መድኃኒት ይምረጡ...</option>';

  try {

    const snapshot =
      await getDocs(
        collection(db, "medicines")
      );

    medicines = [];

    snapshot.forEach((docSnap) => {

      const data =
        docSnap.data();

      const quantity =
        Number(data.quantity) || 0;

      if (!data.name) return;

      medicines.push({

        id: docSnap.id,

        ...data

      });

      const option =
        document.createElement("option");

      option.value =
        docSnap.id;

      option.textContent =
        `${data.name} | Batch: ${data.batch || "-"} | Stock: ${quantity}`;

      medSelect.appendChild(option);

    });

  } catch (error) {

    console.error(
      "Error loading medicines:",
      error
    );

    alert(
      "የመድኃኒቶችን ዝርዝር መጫን አልተቻለም።"
    );

  }

}

// ==========================================
// DISPENSE
// ==========================================

if (dispenseForm) {

  dispenseForm.addEventListener(
    "submit",
    async function (event) {

      event.preventDefault();

      const selectedPatient =
        patients.find(
          p =>
            p.id ===
            patientSelect?.value
        );

      const medId =
        medSelect?.value || "";

      const selectedMedicine =
        medicines.find(
          m =>
            m.id === medId
        );

      const quantity =
        Number(
          document
            .getElementById("quantity")
            ?.value
        );

      const service =
        document
          .getElementById("serviceType")
          ?.value
          .trim() ||
        selectedPatient?.service ||
        "Pharmacy";

      if (!selectedPatient) {

        alert(
          "እባክዎን ታካሚ ይምረጡ።"
        );

        return;
      }

      if (!selectedMedicine) {

        alert(
          "እባክዎን መድኃኒት ይምረጡ።"
        );

        return;
      }

      if (
        !Number.isFinite(quantity) ||
        quantity <= 0
      ) {

        alert(
          "እባክዎን ትክክለኛ Quantity ያስገቡ።"
        );

        return;
      }

      const currentStock =
        Number(
          selectedMedicine.quantity
        ) || 0;

      if (quantity > currentStock) {

        alert(
          `በቂ stock የለም።\n\n` +
          `Available: ${currentStock}\n` +
          `Requested: ${quantity}`
        );

        return;
      }

      const patientName =
        selectedPatient.name ||
        selectedPatient.patientName ||
        "";

      const patientId =
        selectedPatient.patientId ||
        "";

      const cardNumber =
        selectedPatient.cardNumber ||
        "";

      const medName =
        selectedMedicine.name ||
        "";

      const batchNumber =
        selectedMedicine.batch ||
        "";

      const remainingStock =
        currentStock - quantity;

      // ====================================
      // ANTIBIOTIC DETECTION
      // ====================================

      const isAntibiotic =
        detectAntibiotic(medName);

      const antibioticName =
        isAntibiotic
          ? medName
          : "";

      console.log(
        "ANTIBIOTIC CHECK:",
        {
          medicine: medName,
          isAntibiotic,
          antibioticName
        }
      );

      try {

        // ==================================
        // UPDATE STOCK
        // ==================================

        const medicineRef =
          doc(
            db,
            "medicines",
            medId
          );

        await updateDoc(
          medicineRef,
          {
            quantity:
              remainingStock
          }
        );

        // ==================================
        // SAVE DISPENSING
        // ==================================

        await addDoc(
          collection(
            db,
            "dispensing"
          ),
          {

            patientId:
              patientId,

            patientCardNumber:
              cardNumber,

            cardNumber:
              cardNumber,

            patientName:
              patientName,

            medicineId:
              medId,

            medicineName:
              medName,

            batchNumber:
              batchNumber,

            quantity:
              quantity,

            previousStock:
              currentStock,

            remainingStock:
              remainingStock,

            service:
              service,

            date:
              new Date()
                .toISOString()
                .split("T")[0],

            createdAt:
              serverTimestamp(),

            // NEW ANTIBIOTIC DATA
            isAntibiotic:
              isAntibiotic,

            antibioticName:
              antibioticName

          }
        );

        // ==================================
        // RECEIPT
        // ==================================

        const receiptPatient =
          document.getElementById(
            "rPatientName"
          );

        const receiptPatientId =
          document.getElementById(
            "rPatientId"
          );

        const receiptCard =
          document.getElementById(
            "rCardNumber"
          );

        const receiptService =
          document.getElementById(
            "rService"
          );

        const receiptMedicine =
          document.getElementById(
            "rMedName"
          );

        const receiptQuantity =
          document.getElementById(
            "rQty"
          );

        const receiptDate =
          document.getElementById(
            "receiptDate"
          );

        if (receiptPatient) {
          receiptPatient.textContent =
            patientName;
        }

        if (receiptPatientId) {
          receiptPatientId.textContent =
            patientId;
        }

        if (receiptCard) {
          receiptCard.textContent =
            cardNumber;
        }

        if (receiptService) {
          receiptService.textContent =
            service;
        }

        if (receiptMedicine) {
          receiptMedicine.textContent =
            medName;
        }

        if (receiptQuantity) {
          receiptQuantity.textContent =
            quantity;
        }

        if (receiptDate) {

          receiptDate.textContent =
            "ቀን፦ " +
            new Date().toLocaleString(
              "am-ET"
            );

        }

        const receiptBox =
          document.getElementById(
            "receiptBox"
          );

        if (receiptBox) {
          receiptBox.style.display =
            "block";
        }

        alert(
          isAntibiotic
            ? "መድኃኒቱ በስኬት ተሰጥቷል።\n\nAntibiotic Patient ተብሎም ተመዝግቧል።"
            : "መድኃኒቱ በስኬት ተሰጥቷል!"
        );

        dispenseForm.reset();

        if (patientInfo) {
          patientInfo.style.display =
            "none";
        }

        await loadPatients();

        await loadMedicines();

      } catch (error) {

        console.error(
          "Dispense error:",
          error
        );

        alert(
          "መድኃኒቱን ማደል አልተቻለም።\n\n" +
          error.message
        );

      }

    }
  );

}

// ==========================================
// START
// ==========================================

await loadPatients();

await loadMedicines();

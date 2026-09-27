import { db } from "./firebase.js";

import {
  doc,
  getDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


// =========================
// GET MEDICINE ID
// =========================

const id =
  new URLSearchParams(
    window.location.search
  ).get("id");


// =========================
// FORM
// =========================

const form =
  document.getElementById(
    "editMedicineForm"
  );


// =========================
// CHECK ID
// =========================

if (!id) {

  alert("Medicine ID is missing.");

  window.location.href =
    "medicine-list.html";
}


// =========================
// MEDICINE REFERENCE
// =========================

const medicineRef =
  doc(
    db,
    "medicines",
    id
  );


// =========================
// LOAD MEDICINE
// =========================

async function loadMedicine() {

  try {

    const medicineSnap =
      await getDoc(
        medicineRef
      );

    if (!medicineSnap.exists()) {

      alert(
        "Medicine not found."
      );

      window.location.href =
        "medicine-list.html";

      return;
    }

    const medicine =
      medicineSnap.data();


    document.getElementById(
      "editName"
    ).value =
      medicine.name || "";


    document.getElementById(
      "editBatch"
    ).value =
      medicine.batch || "";


    document.getElementById(
      "editQuantity"
    ).value =
      medicine.quantity ?? 0;


    document.getElementById(
      "editUnit"
    ).value =
      medicine.unit || "";


    document.getElementById(
      "editExpiry"
    ).value =
      medicine.expiry || "";


  } catch (error) {

    console.error(
      "Load medicine error:",
      error
    );

    alert(
      "Failed to load medicine:\n" +
      error.message
    );

  }

}


// =========================
// UPDATE MEDICINE
// =========================

if (form) {

  form.addEventListener(
    "submit",
    async function (e) {

      e.preventDefault();


      try {

        const name =
          document
            .getElementById("editName")
            .value
            .trim();


        const batch =
          document
            .getElementById("editBatch")
            .value
            .trim();


        const quantity =
          Number(
            document
              .getElementById("editQuantity")
              .value
          );


        const unit =
          document
            .getElementById("editUnit")
            .value
            .trim();


        const expiry =
          document
            .getElementById("editExpiry")
            .value;


        // =========================
        // VALIDATION
        // =========================

        if (!name) {

          alert(
            "Please enter Medicine Name."
          );

          return;
        }


        if (quantity < 0 || !Number.isFinite(quantity)) {

          alert(
            "Quantity must be 0 or greater."
          );

          return;
        }


        if (!unit) {

          alert(
            "Please enter Unit."
          );

          return;
        }


        // =========================
        // UPDATE FIRESTORE
        // =========================

        await updateDoc(
          medicineRef,
          {

            name:
              name,

            batch:
              batch,

            quantity:
              quantity,

            unit:
              unit,

            expiry:
              expiry

          }
        );


        // =========================
        // SUCCESS
        // =========================

        alert(
          "Medicine updated successfully!"
        );


        // =========================
        // RETURN TO LIST
        // =========================

        window.location.href =
          "medicine-list.html";


      } catch (error) {

        console.error(
          "Update medicine error:",
          error
        );


        alert(
          "Failed to update medicine:\n" +
          error.message
        );

      }

    }
  );

}


// =========================
// START
// =========================

if (id) {

  loadMedicine();

}

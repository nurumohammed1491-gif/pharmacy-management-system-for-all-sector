import { db } from "./firebase.js";

import {
  doc,
  getDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


const form = document.getElementById("editMedicineForm");

const id = new URLSearchParams(window.location.search).get("id");


const medicineRef = doc(db, "medicines", id);


// Load old data

const medicineSnap = await getDoc(medicineRef);


if (medicineSnap.exists()) {

  const medicine = medicineSnap.data();

  document.getElementById("editName").value = medicine.name;
  document.getElementById("editBatch").value = medicine.batch;
  document.getElementById("editQuantity").value = medicine.quantity;
  document.getElementById("editUnit").value = medicine.unit;
  document.getElementById("editExpiry").value = medicine.expiry;

}



// Update data

form.addEventListener("submit", async function(e){

  e.preventDefault();


  await updateDoc(medicineRef, {

    name: document.getElementById("editName").value,
    batch: document.getElementById("editBatch").value,
    quantity: Number(document.getElementById("editQuantity").value),
    unit: document.getElementById("editUnit").value,
    expiry: document.getElementById("editExpiry").value

  });


  alert("Medicine updated successfully!");


  window.location.href = "medicine-list.html";


});

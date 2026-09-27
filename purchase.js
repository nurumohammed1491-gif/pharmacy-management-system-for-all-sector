import { db } from "./firebase.js";
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  updateDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const form = document.getElementById("purchaseForm");

if (form) {
  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const purchase = {
      supplierName: document.getElementById("supplierName").value,
      medicineName: document.getElementById("medicineName").value,
      quantity: Number(document.getElementById("quantity").value),
      date: document.getElementById("purchaseDate").value
    };

    const q = query(
      collection(db, "medicines"),
      where("name", "==", purchase.medicineName)
    );

    const querySnapshot = await getDocs(q);

    querySnapshot.forEach(async (medicineDoc) => {
      const medicine = medicineDoc.data();

      await updateDoc(doc(db, "medicines", medicineDoc.id), {
        quantity: Number(medicine.quantity || 0) + purchase.quantity
      });
    });

    await addDoc(collection(db, "purchases"), purchase);

    alert("Purchase saved successfully!");

    form.reset();
  });
}

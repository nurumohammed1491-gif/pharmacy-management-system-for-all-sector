import { db } from "./firebase.js";
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const form = document.getElementById("supplierForm");

if (form) {

  form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const supplier = {
      name: document.getElementById("supplierName").value,
      phone: document.getElementById("supplierPhone").value,
      address: document.getElementById("supplierAddress").value,
      date: new Date().toLocaleDateString()
    };

    await addDoc(collection(db, "suppliers"), supplier);

    alert("Supplier saved successfully!");

    form.reset();

  });

}

import { db } from "./firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const table = document.getElementById("purchaseTable");

const querySnapshot = await getDocs(collection(db, "purchases"));

querySnapshot.forEach((doc) => {
  const purchase = doc.data();

  table.innerHTML += `
    <tr>
      <td>${purchase.supplierName}</td>
      <td>${purchase.medicineName}</td>
      <td>${purchase.quantity}</td>
      <td>${purchase.date}</td>
    </tr>
  `;
});

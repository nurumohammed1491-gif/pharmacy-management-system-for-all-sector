import { db } from "./firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const table = document.getElementById("stockTable");

const querySnapshot = await getDocs(collection(db, "medicines"));

querySnapshot.forEach((doc) => {
  const medicine = doc.data();

  table.innerHTML += `
    <tr>
      <td>${medicine.name}</td>
      <td>${medicine.batch}</td>
      <td>${medicine.unit}</td>
      <td>${medicine.quantity}</td>
      <td>${medicine.expiry}</td>
    </tr>
  `;
});

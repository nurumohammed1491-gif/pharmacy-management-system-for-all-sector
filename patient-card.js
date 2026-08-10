import { db } from "./firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const table = document.getElementById("patientCardTable");

const querySnapshot = await getDocs(collection(db, "patients"));

querySnapshot.forEach((doc) => {
  const patient = doc.data();

  table.innerHTML += `
    <tr>
      <td>${patient.cardNumber || patient.patientId || "-"}</td>
      <td>${patient.name}</td>
      <td>${patient.phone}</td>
      <td>${patient.service || "Pharmacy"}</td>
      <td>${patient.date || "-"}</td>
    </tr>
  `;
});

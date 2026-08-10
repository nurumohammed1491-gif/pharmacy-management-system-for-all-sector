import { db } from "./firebase.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const table = document.getElementById("historyTable");

const querySnapshot = await getDocs(collection(db, "dispensing"));

querySnapshot.forEach((doc) => {
  const history = doc.data();

  table.innerHTML += `
    <tr>
      <td>${history.patientName}</td>
      <td>${history.medicineName}</td>
      <td>${history.quantity}</td>
      <td>${new Date(history.date).toLocaleDateString()}</td>
    </tr>
  `;
});

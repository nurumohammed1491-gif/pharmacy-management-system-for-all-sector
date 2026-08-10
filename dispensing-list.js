import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


const table =
document.getElementById("dispensingTable");


async function loadDispensing(){

  table.innerHTML = "";


  const snapshot =
  await getDocs(collection(db, "dispensing"));


  snapshot.forEach((doc)=>{

    const data = doc.data();


    table.innerHTML += `

    <tr>
      <td>${data.patientName}</td>
      <td>${data.medicineName}</td>
      <td>${data.batchNumber}</td>
      <td>${data.quantity}</td>
      <td>${data.date}</td>
    </tr>

    `;

  });

}


loadDispensing();

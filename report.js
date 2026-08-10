import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


async function loadReport(){

  const medicines =
  await getDocs(collection(db,"medicines"));

  let totalMedicine = 0;
  let expired = 0;

  const table =
  document.getElementById("reportStock");

  table.innerHTML = "";

  const today = new Date();


  medicines.forEach((doc)=>{

    const data = doc.data();

    totalMedicine++;


    if(data.expiry){

      if(new Date(data.expiry) < today){
        expired++;
      }

    }


    table.innerHTML += `
    <tr>
      <td>${data.name}</td>
      <td>${data.quantity}</td>
    </tr>
    `;

  });


  document.getElementById("reportMedicines").innerHTML =
  totalMedicine;


  document.getElementById("reportExpired").innerHTML =
  expired;



  const patients =
  await getDocs(collection(db,"patients"));

  document.getElementById("reportPatients").innerHTML =
  patients.size;



  const dispensing =
  await getDocs(collection(db,"dispensing"));

  document.getElementById("reportDispensing").innerHTML =
  dispensing.size;
const historyTable =
document.getElementById("reportDispensingList");

if(historyTable){

  historyTable.innerHTML = "";

  dispensing.forEach((doc)=>{

    const data = doc.data();

    historyTable.innerHTML += `
      <tr>
        <td>${data.patientName || "-"}</td>
        <td>${data.medicineName || "-"}</td>
        <td>${data.batchNumber || "-"}</td>
        <td>${data.quantity || 0}</td>
        <td>${data.date || "-"}</td>
      </tr>
    `;

  });

}

}

const searchInput = document.getElementById("searchMedicine");

searchInput.addEventListener("input", () => {
  const value = searchInput.value.toLowerCase();

  const rows = document.querySelectorAll("#reportStock tr");

  rows.forEach(row => {
    const text = row.textContent.toLowerCase();

    if (text.includes(value)) {
      row.style.display = "";
    } else {
      row.style.display = "none";
    }
  });
});

// PDF Export

window.generatePDF = function(){

  const { jsPDF } = window.jspdf;

  const doc = new jsPDF();


  doc.text("Pharmacy Report", 20, 20);

  doc.text(
    "Total Medicines: " +
    document.getElementById("reportMedicines").innerText,
    20,
    40
  );


  doc.text(
    "Total Patients: " +
    document.getElementById("reportPatients").innerText,
    20,
    50
  );


  doc.text(
    "Total Dispensing: " +
    document.getElementById("reportDispensing").innerText,
    20,
    60
  );


  doc.text(
    "Expired Medicines: " +
    document.getElementById("reportExpired").innerText,
    20,
    70
  );


  doc.save("pharmacy-report.pdf");

};



loadReport();;




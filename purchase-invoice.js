import { db } from "./firebase.js";
import { 
  collection, 
  getDocs 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


const table = document.getElementById("invoiceTable");


const snapshot = await getDocs(collection(db, "purchases"));


snapshot.forEach((doc) => {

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
window.downloadPDF = function () {

  const { jsPDF } = window.jspdf;

  const pdf = new jsPDF();

  pdf.text("Pharmacy Purchase Invoice", 20, 20);

  let y = 40;

  document.querySelectorAll("#invoiceTable tr").forEach(row => {

    let data = [];

    row.querySelectorAll("td").forEach(cell => {
      data.push(cell.innerText);
    });

    pdf.text(data.join(" | "), 20, y);

    y += 10;

  });

  pdf.save("purchase-invoice.pdf");

};

import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


window.searchMedicine = async function () {

  let searchValue = document
    .getElementById("searchInput")
    .value
    .toLowerCase()
    .trim();

  let table = document.getElementById("resultTable");

  table.innerHTML = "";


  const querySnapshot = await getDocs(
    collection(db, "medicines")
  );


  let found = false;


  querySnapshot.forEach((doc) => {

    let medicine = doc.data();


    let name = medicine.name?.toLowerCase() || "";
    let batch = medicine.batch?.toLowerCase() || "";


    if (
      name.includes(searchValue) ||
      batch.includes(searchValue)
    ) {

      found = true;


      table.innerHTML += `

      <tr>
        <td>${medicine.name}</td>
        <td>${medicine.batch}</td>
        <td>${medicine.quantity}</td>
        <td>${medicine.expiry}</td>
<td>
${medicine.quantity <= 10 ? "🔴 Low Stock" : "🟢 Available"}
</td>
      </tr>

      `;

    }

  });


  if (!found) {

    table.innerHTML = `
    <tr>
      <td colspan="4">
      Medicine not found
      </td>
    </tr>
    `;

  }


};

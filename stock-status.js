import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


const table = document.getElementById("stockTable");


async function loadStock(){

  table.innerHTML = "";

  const snapshot = await getDocs(
    collection(db,"medicines")
  );


  snapshot.forEach((doc)=>{

    const medicine = doc.data();

    let status = "";
    
    if(medicine.quantity <= 0){
      status = "🔴 Out of Stock";
    }
    else if(medicine.quantity <= 10){
      status = "🟡 Low Stock";
    }
    else{
      status = "🟢 Available";
    }


    table.innerHTML += `

    <tr>
      <td>${medicine.name}</td>
      <td>${medicine.batch}</td>
      <td>${medicine.quantity}</td>
      <td>${status}</td>
    </tr>

    `;

  });

}


loadStock();

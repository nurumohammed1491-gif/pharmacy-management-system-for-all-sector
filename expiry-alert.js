import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


const table = document.getElementById("expiryTable");


async function loadExpiry(){

  table.innerHTML = "";

  const snapshot = await getDocs(
    collection(db, "medicines")
  );


  const today = new Date();


  snapshot.forEach((doc)=>{

    const medicine = doc.data();


    const expiryDate = new Date(medicine.expiry);


    const difference =
    (expiryDate - today) /
    (1000 * 60 * 60 * 24);


    let status = "";


    if(difference < 0){
      status = "🔴 Expired";
    }
    else if(difference <= 90){
      status = "🟡 Near Expiry";
    }
    else{
      status = "🟢 Good";
    }


    table.innerHTML += `

    <tr>
      <td>${medicine.name}</td>
      <td>${medicine.batch}</td>
      <td>${medicine.expiry}</td>
      <td>${status}</td>
    </tr>

    `;

  });

}


loadExpiry();

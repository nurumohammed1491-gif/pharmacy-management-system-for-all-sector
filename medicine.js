import { db } from "./firebase.js";

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


// ADD MEDICINE

const form = document.getElementById("medicineForm");

if (form) {

  form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const medicine = {

      name: document.getElementById("medicineName").value,
      batch: document.getElementById("batchNumber").value,
      quantity: Number(document.getElementById("quantity").value),
      unit: document.getElementById("unit").value,
      expiry: document.getElementById("expiryDate").value

    };


    await addDoc(collection(db, "medicines"), medicine);

    alert("Medicine saved to Firebase!");

    form.reset();

  });

}



// EXPIRY STATUS

function getExpiryStatus(expiryDate){

  const today = new Date();
  const expiry = new Date(expiryDate);


  const months =
  (expiry.getFullYear() - today.getFullYear()) * 12 +
  (expiry.getMonth() - today.getMonth());


  if(months < 0){

    return "Expired";

  }else if(months < 3){

    return "🔴 Expiring Soon";

  }else if(months < 6){

    return "🟠 Warning";

  }else{

    return "🟢 Good";

  }

}



// MEDICINE LIST

const tableBody = document.getElementById("medicineTableBody");


if(tableBody){

 const querySnapshot = await getDocs(collection(db,"medicines"));


 querySnapshot.forEach((medicineDoc)=>{


 const medicine = medicineDoc.data();


 tableBody.innerHTML += `

<tr>

<td>${medicine.name}</td>

<td>${medicine.batch}</td>

<td>${medicine.quantity}</td>

<td>${medicine.unit}</td>

<td>${medicine.expiry}</td>

<td>${getExpiryStatus(medicine.expiry)}</td>


<td>

<button onclick="deleteMedicine('${medicineDoc.id}')">

Delete

</button>

</td>


<td>

<button onclick="editMedicine('${medicineDoc.id}')">

Edit

</button>

</td>


</tr>

`;

 });

}




// DELETE MEDICINE

window.editMedicine = function(id){

  window.location.href = "medicine-edit.html?id=" + id;

};
window.deleteMedicine = async function(id){


if(confirm("Are you sure you want to delete this medicine?")){


await deleteDoc(doc(db,"medicines",id));


alert("Medicine deleted successfully!");


location.reload();


}


};


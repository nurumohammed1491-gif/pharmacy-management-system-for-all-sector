import { db } from "./firebase.js";

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  updateDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


const form = document.getElementById("dispenseForm");


if(form){

form.addEventListener("submit", async function(event){

event.preventDefault();;
const dispensing = {

patientName: document.getElementById("patientName").value,

medicineName: document.getElementById("medicineName").value,

batchNumber: document.getElementById("medicineBatch").value,

quantity: Number(document.getElementById("dispenseQuantity").value),

date: document.getElementById("serviceDate")?.value || new Date().toISOString()

};



// find medicine

const q = query(

collection(db,"medicines"),

where("name","==",dispensing.medicineName)

);


const querySnapshot = await getDocs(q);



querySnapshot.forEach(async (medicineDoc)=>{


const medicineData = medicineDoc.data();


const newQuantity =
medicineData.quantity - dispensing.quantity;



await updateDoc(

doc(db,"medicines",medicineDoc.id),

{

quantity:newQuantity

}

);


});



// save dispensing record

await addDoc(

collection(db,"dispensing"),

dispensing

);



alert("Medicine dispensed successfully!");


form.reset();


});


}

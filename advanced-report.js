import { db } from "./firebase.js";
import { 
  collection, 
  getDocs 
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


let totalPurchase = 0;
let totalDispensing = 0;
let currentStock = 0;


// Purchase Total

const purchaseSnapshot = await getDocs(
  collection(db, "purchases")
);

purchaseSnapshot.forEach((doc) => {

  const data = doc.data();

  totalPurchase += Number(data.quantity);

});


// Dispensing Total

const dispensingSnapshot = await getDocs(
  collection(db, "dispensing")
);

dispensingSnapshot.forEach((doc) => {

  const data = doc.data();

  totalDispensing += Number(data.quantity);

});


// Current Stock

const medicineSnapshot = await getDocs(
  collection(db, "medicines")
);

medicineSnapshot.forEach((doc) => {

  const data = doc.data();

  currentStock += Number(data.quantity);

});



document.getElementById("totalPurchase").innerHTML =
totalPurchase;


document.getElementById("totalDispensing").innerHTML =
totalDispensing;


document.getElementById("currentStock").innerHTML =
currentStock;

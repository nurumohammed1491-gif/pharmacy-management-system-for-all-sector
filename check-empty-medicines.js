import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const snapshot = await getDocs(
  collection(db, "medicines")
);

console.log("TOTAL:", snapshot.size);

snapshot.forEach((medicineDoc) => {

  const data = medicineDoc.data();

  const name = String(data.name || "").trim();

  if (!name) {
    console.log(
      "EMPTY MEDICINE ID:",
      medicineDoc.id
    );
  }

});

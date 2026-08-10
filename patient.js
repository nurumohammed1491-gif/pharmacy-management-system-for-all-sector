import { db } from "./firebase.js";

import {
  collection,
  addDoc,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const form = document.getElementById("patientForm");

if (form) {

  form.addEventListener("submit", async function(event) {

    event.preventDefault();

    try {

      const patientsSnapshot =
        await getDocs(collection(db, "patients"));

      const patientNumber =
        patientsSnapshot.size + 1;

      const patient = {

        cardNumber:
          "P00" + patientNumber,

        name:
          document.getElementById("patientName").value,

        phone:
          document.getElementById("phoneNumber").value,

        patientId:
          document.getElementById("patientId").value,

        service:
          document.getElementById("serviceType").value,

        appointmentDate:
          document.getElementById("appointmentDate").value,

        date:
          new Date().toLocaleDateString()

      };

      await addDoc(
        collection(db, "patients"),
        patient
      );

      alert("Patient saved to Firebase!");

      form.reset();

    } catch (error) {

      console.error("Error saving patient:", error);

      alert("Error saving patient: " + error.message);

    }

  });

}

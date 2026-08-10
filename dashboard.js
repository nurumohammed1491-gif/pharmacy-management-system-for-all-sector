import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

async function loadDashboard() {

  // Medicines
  const medicinesSnapshot =
    await getDocs(collection(db, "medicines"));

  let totalMedicines = 0;
  let totalStock = 0;
  let lowStock = 0;
  let expired = 0;

  const today = new Date();

  medicinesSnapshot.forEach((doc) => {

    const medicine = doc.data();

    totalMedicines++;

    // Total Stock
    totalStock += Number(medicine.quantity) || 0;

    // Low Stock
    if (Number(medicine.quantity) <= 10) {
      lowStock++;
    }

    // Expired
    if (medicine.expiry) {

      const expiryDate =
        new Date(medicine.expiry);

      if (expiryDate < today) {
        expired++;
      }
    }

  });

  document.getElementById("totalMedicines").innerHTML =
    totalMedicines;

  document.getElementById("totalStock").innerHTML =
    totalStock;

  document.getElementById("lowStock").innerHTML =
    lowStock;

  document.getElementById("expiredMedicines").innerHTML =
    expired;


  // Patients
  const patientsSnapshot =
    await getDocs(collection(db, "patients"));

  document.getElementById("totalPatients").innerHTML =
    patientsSnapshot.size;


  // Dispensing
  const dispensingSnapshot =
    await getDocs(collection(db, "dispensing"));

  document.getElementById("totalDispensing").innerHTML =
    dispensingSnapshot.size;

}

loadDashboard();

// Upcoming Appointments
let upcomingAppointments = 0;

patientsSnapshot.forEach((doc) => {

  const patient = doc.data();

  if (!patient.appointmentDate) {
    return;
  }

  const appointmentDate =
    new Date(patient.appointmentDate);

  appointmentDate.setHours(0, 0, 0, 0);

  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);

  const difference =
    Math.ceil(
      (appointmentDate - todayDate) /
      (1000 * 60 * 60 * 24)
    );

  if (difference >= 0 && difference <= 7) {
    upcomingAppointments++;
  }

});

document.getElementById("upcomingAppointments").innerHTML =
  upcomingAppointments;

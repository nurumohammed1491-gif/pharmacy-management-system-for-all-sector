import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

import { db } from "./firebase.js";

const collections = {
  medicines: "medicineCount",
  inventory: "inventoryCount",
  patients: "patientCount",
  dispensing: "dispensingCount"
};

const connectionStatus = document.getElementById("connectionStatus");
const syncMessage = document.getElementById("syncMessage");
const lastSync = document.getElementById("lastSync");
const syncNowBtn = document.getElementById("syncNowBtn");

function updateConnection() {
  if (navigator.onLine) {
    connectionStatus.textContent = "🟢 Online — Firebase connection available";
    connectionStatus.className = "sync-status online";
  } else {
    connectionStatus.textContent = "🔴 Offline — Local data will remain available";
    connectionStatus.className = "sync-status offline";
  }
}

async function loadDataCounts() {
  syncMessage.textContent = "Loading data...";

  try {
    for (const [collectionName, elementId] of Object.entries(collections)) {
      const snapshot = await getDocs(collection(db, collectionName));
      document.getElementById(elementId).textContent = snapshot.size;
    }

    syncMessage.textContent = "✅ Data is synchronized with Firebase.";
    lastSync.textContent = new Date().toLocaleString();

    localStorage.setItem(
      "lastDataSync",
      new Date().toISOString()
    );

  } catch (error) {
    console.error(error);

    syncMessage.textContent =
      navigator.onLine
        ? "⚠️ Sync could not be completed. Please try again."
        : "📴 Offline mode. Local data remains available.";

  }
}

function restoreLastSync() {
  const saved = localStorage.getItem("lastDataSync");

  if (saved) {
    lastSync.textContent = new Date(saved).toLocaleString();
  }
}

syncNowBtn.addEventListener("click", loadDataCounts);

window.addEventListener("online", () => {
  updateConnection();
  loadDataCounts();
});

window.addEventListener("offline", updateConnection);

document.getElementById("backBtn").addEventListener("click", () => {
  window.location.href = "index.html";
});

updateConnection();
restoreLastSync();
loadDataCounts();

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const table = document.getElementById("expiryTable");
const searchInput = document.getElementById("expirySearch");

const expiredCountEl = document.getElementById("expiredCount");
const nearExpiryCountEl = document.getElementById("nearExpiryCount");
const totalAlertCountEl = document.getElementById("totalAlertCount");
const printBtn = document.getElementById("printExpiryBtn");

const NEAR_EXPIRY_DAYS = 90;

let inventoryItems = [];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getExpiryValue(item) {
  return item.expiryDate || item.expiry || "";
}

function parseDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  date.setHours(0, 0, 0, 0);
  return date;
}

function getDaysUntilExpiry(value) {
  const expiryDate = parseDate(value);

  if (!expiryDate) {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.floor(
    (expiryDate.getTime() - today.getTime()) /
    (1000 * 60 * 60 * 24)
  );
}

function getStatus(item) {
  const expiryValue = getExpiryValue(item);
  const days = getDaysUntilExpiry(expiryValue);

  if (days === null) {
    return {
      type: "unknown",
      text: "⚪ No Valid Expiry Date"
    };
  }

  if (days < 0) {
    return {
      type: "expired",
      text: "🔴 Expired"
    };
  }

  if (days <= NEAR_EXPIRY_DAYS) {
    return {
      type: "near",
      text: "🟡 Near Expiry"
    };
  }

  return {
    type: "good",
    text: "🟢 Good"
  };
}

function formatExpiryDate(value) {
  if (!value) return "";

  const date = parseDate(value);

  if (!date) {
    return value;
  }

  return date.toISOString().slice(0, 10);
}

function render() {
  const search = searchInput.value.trim().toLowerCase();

  const alertItems = inventoryItems
    .map(item => ({
      item,
      status: getStatus(item)
    }))
    .filter(({ status }) =>
      status.type === "expired" || status.type === "near"
    );

  const expiredCount = alertItems.filter(
    ({ status }) => status.type === "expired"
  ).length;

  const nearCount = alertItems.filter(
    ({ status }) => status.type === "near"
  ).length;

  expiredCountEl.textContent = expiredCount;
  nearExpiryCountEl.textContent = nearCount;
  totalAlertCountEl.textContent = alertItems.length;

  const filtered = alertItems.filter(({ item }) => {
    const medicineName =
      item.medicineName ||
      item.name ||
      "";

    const batch =
      item.batchNumber ||
      item.batch ||
      "";

    return (
      medicineName.toLowerCase().includes(search) ||
      batch.toLowerCase().includes(search)
    );
  });

  filtered.sort((a, b) => {
    const dateA = parseDate(getExpiryValue(a.item));
    const dateB = parseDate(getExpiryValue(b.item));

    if (!dateA && !dateB) return 0;
    if (!dateA) return 1;
    if (!dateB) return -1;

    return dateA - dateB;
  });

  if (filtered.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="6" class="empty-message">
          ${alertItems.length === 0
            ? "No expired or near-expiry medicines."
            : "No matching medicine found."}
        </td>
      </tr>
    `;
    return;
  }

  table.innerHTML = filtered.map(({ item, status }) => {
    const medicineName =
      item.medicineName ||
      item.name ||
      "—";

    const batch =
      item.batchNumber ||
      item.batch ||
      "—";

    const expiry =
      getExpiryValue(item);

    const quantity =
      Number(item.quantity ?? 0);

    const unit =
      item.unit ||
      "—";

    const statusClass =
      status.type === "expired"
        ? "status-expired"
        : "status-near";

    return `
      <tr>
        <td>${escapeHtml(medicineName)}</td>
        <td>${escapeHtml(batch)}</td>
        <td>${escapeHtml(formatExpiryDate(expiry))}</td>
        <td>${escapeHtml(quantity)}</td>
        <td>${escapeHtml(unit)}</td>
        <td class="${statusClass}">
          ${escapeHtml(status.text)}
        </td>
      </tr>
    `;
  }).join("");
}

function loadExpiryAlerts() {
  const inventoryRef = collection(db, "inventory");

  onSnapshot(
    inventoryRef,
    snapshot => {
      inventoryItems = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      render();
    },
    error => {
      console.error("Expiry Alert error:", error);

      table.innerHTML = `
        <tr>
          <td colspan="6" class="empty-message">
            Failed to load expiry information.
          </td>
        </tr>
      `;
    }
  );
}

searchInput.addEventListener("input", render);

printBtn.addEventListener("click", () => {
  window.print();
});

loadExpiryAlerts();

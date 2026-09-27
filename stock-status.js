import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const table = document.getElementById("stockTable");

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getStatus(quantity) {
  const qty = Number(quantity) || 0;

  if (qty <= 0) {
    return {
      text: "🔴 Out of Stock",
      className: "out-stock"
    };
  }

  if (qty <= 10) {
    return {
      text: "🟡 Low Stock",
      className: "low-stock"
    };
  }

  return {
    text: "🟢 Available",
    className: "available"
  };
}

async function loadStock() {
  if (!table) return;

  table.innerHTML = `
    <tr>
      <td colspan="5">Loading stock...</td>
    </tr>
  `;

  try {
    const snapshot = await getDocs(
      collection(db, "inventory")
    );

    table.innerHTML = "";

    if (snapshot.empty) {
      table.innerHTML = `
        <tr>
          <td colspan="5">
            No inventory records found.
          </td>
        </tr>
      `;
      return;
    }

    const records = [];

    snapshot.forEach((docSnapshot) => {
      const item = docSnapshot.data();

      const name =
        item.medicineName ||
        item.name ||
        "-";

      const batch =
        item.batchNumber ||
        item.batch ||
        "-";

      const quantity =
        Number(item.quantity) || 0;

      const unit =
        item.unit || "-";

      const status = getStatus(quantity);

      records.push({
        name,
        batch,
        quantity,
        unit,
        status
      });
    });

    records.sort((a, b) => a.quantity - b.quantity);

    records.forEach((item) => {
      const row = document.createElement("tr");

      row.innerHTML = `
        <td>
          <strong>${escapeHtml(item.name)}</strong>
        </td>

        <td>
          ${escapeHtml(item.batch)}
        </td>

        <td>
          ${item.quantity.toLocaleString("en-US")}
        </td>

        <td>
          ${escapeHtml(item.unit)}
        </td>

        <td class="${item.status.className}">
          ${item.status.text}
        </td>
      `;

      table.appendChild(row);
    });

  } catch (error) {
    console.error("Stock Status error:", error);

    table.innerHTML = `
      <tr>
        <td colspan="5">
          ❌ Failed to load stock status.<br>
          ${escapeHtml(error?.message || "Unknown error")}
        </td>
      </tr>
    `;
  }
}

loadStock();

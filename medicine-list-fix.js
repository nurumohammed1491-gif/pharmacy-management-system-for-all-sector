import { db } from "./firebase.js";
import {
  collection,
  onSnapshot,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const table = document.getElementById("medicineTableBody");
const search = document.getElementById("medicineSearch");
const filter = document.getElementById("stockFilter");

let medicines = [];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function expiryStatus(date) {
  if (!date) return "No Expiry";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(date);
  expiry.setHours(0, 0, 0, 0);

  if (isNaN(expiry.getTime())) return "No Expiry";

  const days = Math.ceil(
    (expiry - today) / (1000 * 60 * 60 * 24)
  );

  if (days < 0) return "❌ Expired";
  if (days <= 90) return "⚠️ Expiring Soon";
  return "🟢 Good";
}

function stockStatus(quantity) {
  const q = Number(quantity) || 0;

  if (q <= 0) return "out-of-stock";
  if (q <= 10) return "low-stock";
  return "good";
}

function getMedicineDisplayName(item) {
  const baseName =
    String(item.name || item.medicineName || "").trim();

  const strength =
    String(item.strength || "").trim();

  const dosageForm =
    String(item.dosageForm || "").trim();

  if (!baseName) {
    return [strength, dosageForm]
      .filter(Boolean)
      .join(" ")
      .trim() || "-";
  }

  const lowerBase = baseName.toLowerCase();

  const hasStrength =
    !strength ||
    lowerBase.includes(strength.toLowerCase());

  const hasDosageForm =
    !dosageForm ||
    lowerBase.includes(dosageForm.toLowerCase());

  if (hasStrength && hasDosageForm) {
    return baseName;
  }

  return [
    baseName,
    strength,
    dosageForm
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}

function displayMedicines() {
  if (!table) return;

  const searchText = (search?.value || "").toLowerCase().trim();
  const stock = filter?.value || "all";

  const list = medicines.filter(med => {
    const name = getMedicineDisplayName(med).toLowerCase();
    const batch = String(med.batchNumber || med.batch || "").toLowerCase();
    const quantity = Number(med.quantity) || 0;

    const matchesSearch =
      !searchText ||
      name.includes(searchText) ||
      batch.includes(searchText);

    const matchesStock =
      stock === "all" || stockStatus(quantity) === stock;

    return matchesSearch && matchesStock;
  });

  table.innerHTML = "";

  if (list.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center;padding:25px;">
          📦 ምንም የተመዘገበ መድኃኒት አልተገኘም።
        </td>
      </tr>
    `;
    return;
  }

  list.forEach(med => {
    const name = getMedicineDisplayName(med);
    const batch = med.batchNumber || med.batch || "-";
    const quantity = Number(med.quantity) || 0;
    const unit = med.unit || "-";
    const expiry = med.expiryDate || med.expiry || "-";

    const row = document.createElement("tr");

    row.innerHTML = `
      <td><strong>${escapeHtml(name)}</strong></td>
      <td>${escapeHtml(batch)}</td>
      <td>${quantity}</td>
      <td>${escapeHtml(unit)}</td>
      <td>${escapeHtml(expiry)}</td>
      <td>${expiryStatus(expiry)}</td>
      <td>
        <button type="button" class="deleteMedicineBtn"
          data-id="${escapeHtml(med.id)}">
          🗑️ Delete
        </button>
      </td>
      <td>
        <a href="medicine-registration.html?edit=${encodeURIComponent(med.id)}">
          ✏️ Edit
        </a>
      </td>
    `;

    table.appendChild(row);
  });

  document.querySelectorAll(".deleteMedicineBtn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;

      if (!confirm("ይህን መድኃኒት ማጥፋት ይፈልጋሉ?")) return;

      try {
        await deleteDoc(doc(db, "medicines", id));
      } catch (error) {
        alert("Delete failed: " + error.message);
      }
    });
  });
}

onSnapshot(
  collection(db, "medicines"),
  snapshot => {
    medicines = [];

    snapshot.forEach(item => {
      medicines.push({
        id: item.id,
        ...item.data()
      });
    });

    displayMedicines();
  },
  error => {
    console.error(error);

    if (table) {
      table.innerHTML = `
        <tr>
          <td colspan="8"
            style="color:red;text-align:center;padding:25px;">
            ❌ Medicine loading failed
            <br>
            <small>${escapeHtml(error.message)}</small>
          </td>
        </tr>
      `;
    }
  }
);

search?.addEventListener("input", displayMedicines);
filter?.addEventListener("change", displayMedicines);

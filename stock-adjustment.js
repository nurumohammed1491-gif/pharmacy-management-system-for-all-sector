console.log("STOCK ADJUSTMENT JS STARTED");

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot,
  doc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const inventoryCollection = collection(db, "inventory");
const adjustmentCollection = collection(db, "stockAdjustments");
const binCardCollection = collection(db, "binCard");

const form = document.getElementById("adjustmentForm");
const inventorySelect = document.getElementById("adjustmentInventoryId");
const typeSelect = document.getElementById("adjustmentType");
const quantityInput = document.getElementById("adjustmentQuantity");
const unitInput = document.getElementById("adjustmentUnit");
const dateInput = document.getElementById("adjustmentDate");
const reasonInput = document.getElementById("adjustmentReason");
const availableStock = document.getElementById("availableStock");
const table = document.getElementById("adjustmentTableBody");
const searchInput = document.getElementById("adjustmentSearch");
const typeFilter = document.getElementById("adjustmentTypeFilter");
const message = document.getElementById("message");

const totalAdjustments = document.getElementById("totalAdjustments");
const totalLoss = document.getElementById("totalLoss");
const totalAdjustmentPlus = document.getElementById("totalAdjustmentPlus");
const totalAdjustmentMinus = document.getElementById("totalAdjustmentMinus");

let inventoryList = [];
let adjustmentList = [];

function todayString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

if (dateInput) {
  dateInput.value = todayString();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function setMessage(text) {
  if (message) {
    message.textContent = text;
  }
}

function getMedicineName(item) {
  return item.medicineName || item.name || "-";
}

function getBatch(item) {
  return item.batchNumber || item.batch || "-";
}

function getUnit(item) {
  return item.unit || "";
}

function getQuantity(item) {
  return Number(item.quantity) || 0;
}

function getTypeLabel(type) {
  if (type === "LOSS") return "Loss";
  if (type === "ADJUSTMENT_PLUS") return "Adjustment +";
  if (type === "ADJUSTMENT_MINUS") return "Adjustment −";
  return type || "-";
}

function getTypeClass(type) {
  if (type === "LOSS") return "loss";
  if (type === "ADJUSTMENT_PLUS") return "adjust-plus";
  if (type === "ADJUSTMENT_MINUS") return "adjust-minus";
  return "";
}

function generateReference() {
  return "ADJ-" + Date.now().toString(36).toUpperCase();
}

function loadInventoryOptions() {
  if (!inventorySelect) return;

  const currentValue = inventorySelect.value;

  inventorySelect.innerHTML =
    '<option value="">Select medicine and batch...</option>';

  const sorted = [...inventoryList].sort((a, b) =>
    getMedicineName(a).localeCompare(getMedicineName(b))
  );

  sorted.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;

    const stock = getQuantity(item);
    const unit = getUnit(item);
    const batch = getBatch(item);

    option.textContent =
      `${getMedicineName(item)} | Batch: ${batch} | Stock: ${stock}${unit ? " " + unit : ""}`;

    inventorySelect.appendChild(option);
  });

  if (currentValue && inventoryList.some(item => item.id === currentValue)) {
    inventorySelect.value = currentValue;
  }

  updateSelectedMedicineInfo();
}

function updateSelectedMedicineInfo() {
  const selected = inventoryList.find(
    item => item.id === inventorySelect?.value
  );

  if (!selected) {
    if (availableStock) {
      availableStock.textContent = "Available Stock: -";
    }

    if (unitInput) {
      unitInput.value = "";
    }

    return;
  }

  const stock = getQuantity(selected);
  const unit = getUnit(selected);

  if (availableStock) {
    availableStock.textContent =
      `Available Stock: ${stock}${unit ? " " + unit : ""}`;
  }

  if (unitInput) {
    unitInput.value = unit;
  }
}

if (inventorySelect) {
  inventorySelect.addEventListener(
    "change",
    updateSelectedMedicineInfo
  );
}

function displayAdjustments() {
  if (!table) return;

  const searchText =
    String(searchInput?.value || "").trim().toLowerCase();

  const selectedType = typeFilter?.value || "";

  let rows = [...adjustmentList];

  if (selectedType) {
    rows = rows.filter(item => item.transactionType === selectedType);
  }

  if (searchText) {
    rows = rows.filter(item => {
      const text = [
        item.referenceId,
        item.medicineName,
        item.name,
        item.batchNumber,
        item.batch,
        item.transactionType,
        getTypeLabel(item.transactionType),
        item.reason,
        item.remark,
        item.date
      ]
        .join(" ")
        .toLowerCase();

      return text.includes(searchText);
    });
  }

  rows.sort((a, b) => {
    const da = String(a.date || a.createdAt || "");
    const db = String(b.date || b.createdAt || "");
    return db.localeCompare(da);
  });

  if (!rows.length) {
    table.innerHTML = `
      <tr>
        <td colspan="9" style="text-align:center;padding:20px;">
          No Loss or Adjustment records found.
        </td>
      </tr>
    `;
    return;
  }

  table.innerHTML = rows.map(item => {
    const type = item.transactionType || "";
    const qty = Number(item.quantityAdjusted ?? item.quantity ?? 0);
    const previous = Number(item.previousStock ?? 0);
    const balance = Number(item.balance ?? item.remainingStock ?? 0);

    return `
      <tr>
        <td>${escapeHtml(item.date || "-")}</td>
        <td>${escapeHtml(item.referenceId || "-")}</td>
        <td>${escapeHtml(item.medicineName || item.name || "-")}</td>
        <td>${escapeHtml(item.batchNumber || item.batch || "-")}</td>
        <td class="${getTypeClass(type)}">
          ${escapeHtml(getTypeLabel(type))}
        </td>
        <td>${qty} ${escapeHtml(item.unit || "")}</td>
        <td>${previous}</td>
        <td>${balance}</td>
        <td>${escapeHtml(item.reason || item.remark || "-")}</td>
      </tr>
    `;
  }).join("");
}

function updateSummary() {
  let loss = 0;
  let plus = 0;
  let minus = 0;

  adjustmentList.forEach(item => {
    const qty = Number(item.quantityAdjusted ?? item.quantity ?? 0);

    if (item.transactionType === "LOSS") {
      loss += qty;
    } else if (item.transactionType === "ADJUSTMENT_PLUS") {
      plus += qty;
    } else if (item.transactionType === "ADJUSTMENT_MINUS") {
      minus += qty;
    }
  });

  if (totalAdjustments) {
    totalAdjustments.textContent = adjustmentList.length;
  }

  if (totalLoss) {
    totalLoss.textContent = loss;
  }

  if (totalAdjustmentPlus) {
    totalAdjustmentPlus.textContent = plus;
  }

  if (totalAdjustmentMinus) {
    totalAdjustmentMinus.textContent = minus;
  }
}

onSnapshot(
  inventoryCollection,
  snapshot => {
    inventoryList = [];

    snapshot.forEach(docSnap => {
      inventoryList.push({
        id: docSnap.id,
        ...docSnap.data()
      });
    });

    loadInventoryOptions();

    if (!navigator.onLine) {
      setMessage(
        "🟠 Offline mode. Inventory data is available locally. Changes will sync automatically."
      );
    }
  },
  error => {
    console.error("Inventory loading error:", error);
    setMessage("❌ Inventory could not be loaded: " + error.message);
  }
);

onSnapshot(
  adjustmentCollection,
  snapshot => {
    adjustmentList = [];

    snapshot.forEach(docSnap => {
      adjustmentList.push({
        id: docSnap.id,
        ...docSnap.data()
      });
    });

    displayAdjustments();
    updateSummary();
  },
  error => {
    console.error("Adjustment loading error:", error);

    if (table) {
      table.innerHTML = `
        <tr>
          <td colspan="9" style="color:red;text-align:center;padding:20px;">
            ❌ Adjustment history could not be loaded.
            <br>
            <small>${escapeHtml(error.message)}</small>
          </td>
        </tr>
      `;
    }
  }
);

if (form) {
  form.addEventListener("submit", async event => {
    event.preventDefault();

    const inventoryId = inventorySelect?.value || "";
    const type = typeSelect?.value || "";
    const qty = Number(quantityInput?.value);
    const date = dateInput?.value || todayString();
    const reason = String(reasonInput?.value || "").trim();

    const selectedItem = inventoryList.find(
      item => item.id === inventoryId
    );

    if (!selectedItem) {
      alert("Please select a medicine and batch.");
      return;
    }

    if (!type) {
      alert("Please select Loss or Adjustment type.");
      return;
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      alert("Please enter a valid quantity.");
      return;
    }

    if (!date) {
      alert("Please select a date.");
      return;
    }

    const previousStock = getQuantity(selectedItem);

    let stockChange = 0;

    if (type === "LOSS" || type === "ADJUSTMENT_MINUS") {
      stockChange = -qty;
    }

    if (type === "ADJUSTMENT_PLUS") {
      stockChange = qty;
    }

    const remainingStock = previousStock + stockChange;

    if (remainingStock < 0) {
      alert(
        `Stock cannot become negative.\n\nAvailable Stock: ${previousStock}\nRequested: ${qty}`
      );
      return;
    }

    const referenceId = generateReference();

    const inventoryRef = doc(
      db,
      "inventory",
      selectedItem.id
    );

    const adjustmentRef = doc(
      db,
      "stockAdjustments",
      referenceId
    );

    const binRef = doc(
      db,
      "binCard",
      referenceId
    );

    const unitPrice = Number(selectedItem.unitPrice) || 0;
    const newTotalPrice = remainingStock * unitPrice;

    const batch = writeBatch(db);

    batch.update(inventoryRef, {
      quantity: remainingStock,
      totalPrice: newTotalPrice,
      updatedAt: new Date().toISOString()
    });

    batch.set(adjustmentRef, {
      referenceId,
      inventoryId: selectedItem.id,

      medicineName: getMedicineName(selectedItem),
      name: getMedicineName(selectedItem),

      batchNumber: getBatch(selectedItem),
      batch: getBatch(selectedItem),

      transactionType: type,

      quantityAdjusted: qty,
      quantity: qty,

      previousStock,
      balance: remainingStock,
      remainingStock,

      unit: getUnit(selectedItem),

      date,
      reason,
      remark: reason,

      createdAt: new Date().toISOString(),

      source: "Stock Loss / Adjustment"
    });

    batch.set(binRef, {
      referenceId,
      inventoryId: selectedItem.id,

      medicineName: getMedicineName(selectedItem),
      name: getMedicineName(selectedItem),

      batchNumber: getBatch(selectedItem),
      batch: getBatch(selectedItem),

      date,

      received: type === "ADJUSTMENT_PLUS" ? qty : 0,
      issued: type === "ADJUSTMENT_PLUS" ? 0 : qty,

      balance: remainingStock,
      quantity: remainingStock,

      unit: getUnit(selectedItem),

      issuedTo: "Pharmacy",
      department: "Pharmacy",

      remark:
        `${getTypeLabel(type)}${reason ? " - " + reason : ""}`,

      transactionType: type,

      createdAt: new Date().toISOString()
    });

    try {
      await batch.commit();

      const offlineMessage = navigator.onLine
        ? ""
        : "\n\n🟠 You are offline. The change has been queued and will sync automatically when internet returns.";

      alert(
        `✅ ${getTypeLabel(type)} saved successfully.\n\n` +
        `Medicine: ${getMedicineName(selectedItem)}\n` +
        `Batch: ${getBatch(selectedItem)}\n` +
        `Quantity: ${qty}\n` +
        `Previous Stock: ${previousStock}\n` +
        `New Balance: ${remainingStock}` +
        offlineMessage
      );

      form.reset();

      if (dateInput) {
        dateInput.value = todayString();
      }

      updateSelectedMedicineInfo();

      setMessage(
        "✅ Stock updated successfully. Bin Card was also updated."
      );

    } catch (error) {
      console.error("Stock adjustment error:", error);

      alert(
        "❌ Stock adjustment could not be saved.\n\n" +
        error.message
      );
    }
  });
}

if (searchInput) {
  searchInput.addEventListener("input", displayAdjustments);
}

if (typeFilter) {
  typeFilter.addEventListener("change", displayAdjustments);
}

const clearButton = document.getElementById("clearAdjustmentBtn");

if (clearButton) {
  clearButton.addEventListener("click", () => {
    form?.reset();

    if (dateInput) {
      dateInput.value = todayString();
    }

    updateSelectedMedicineInfo();
  });
}

const exportButton =
  document.getElementById("exportAdjustmentExcelBtn");

if (exportButton) {
  exportButton.addEventListener("click", () => {
    if (!adjustmentList.length) {
      alert("There are no Loss or Adjustment records to export.");
      return;
    }

    if (typeof XLSX === "undefined") {
      alert("Excel library could not be loaded.");
      return;
    }

    const rows = adjustmentList.map(item => ({
      Date: item.date || "",
      Reference: item.referenceId || "",
      Medicine: item.medicineName || item.name || "",
      "Batch No.": item.batchNumber || item.batch || "",
      Type: getTypeLabel(item.transactionType),
      Quantity: Number(
        item.quantityAdjusted ?? item.quantity ?? 0
      ),
      Unit: item.unit || "",
      "Previous Stock": Number(item.previousStock ?? 0),
      Balance: Number(
        item.balance ?? item.remainingStock ?? 0
      ),
      Reason: item.reason || item.remark || ""
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Loss & Adjustment"
    );

    const fileDate = todayString();

    XLSX.writeFile(
      workbook,
      `stock-loss-adjustment-${fileDate}.xlsx`
    );
  });
}

const printButton =
  document.getElementById("printAdjustmentBtn");

if (printButton) {
  printButton.addEventListener("click", () => {
    window.print();
  });
}

displayAdjustments();
updateSummary();

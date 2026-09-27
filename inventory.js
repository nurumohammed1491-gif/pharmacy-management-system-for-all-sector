console.log("INVENTORY.JS STARTED");

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const inventoryCollection = collection(db, "inventory");
const medicinesCollection = collection(db, "medicines");
const binCardCollection = collection(db, "binCard");

const form = document.getElementById("inventoryForm");
const table = document.getElementById("inventoryTableBody");
const search = document.getElementById("inventorySearch");

const medicineName = document.getElementById("invMedicineName");
const batch = document.getElementById("invBatch");
const expiry = document.getElementById("invExpiry");
const quantity = document.getElementById("invQuantity");
const unit = document.getElementById("invUnit");
const unitPrice = document.getElementById("invUnitPrice");
const totalPrice = document.getElementById("invTotalPrice");
const remark = document.getElementById("invRemark");

const inventoryImageInput =
  document.getElementById("invImage");

let editingImageData = "";

const MAX_IMAGE_BYTES = 450 * 1024;
const IMAGE_MAX_WIDTH = 700;
const IMAGE_MAX_HEIGHT = 700;

function compressInventoryImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      reject(new Error("Selected file is not an image."));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () =>
      reject(new Error("Could not read the selected image."));

    reader.onload = () => {
      const img = new Image();

      img.onerror = () =>
        reject(new Error("Could not process the selected image."));

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        const scale = Math.min(
          1,
          IMAGE_MAX_WIDTH / width,
          IMAGE_MAX_HEIGHT / height
        );

        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Image processing is not supported."));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.72;
        let dataUrl =
          canvas.toDataURL("image/jpeg", quality);

        while (
          dataUrl.length > MAX_IMAGE_BYTES * 1.37 &&
          quality > 0.35
        ) {
          quality -= 0.08;
          dataUrl =
            canvas.toDataURL("image/jpeg", quality);
        }

        const estimatedBytes =
          Math.ceil((dataUrl.length * 3) / 4);

        if (estimatedBytes > MAX_IMAGE_BYTES) {
          reject(
            new Error(
              "Image is too large. Please choose a smaller screenshot."
            )
          );
          return;
        }

        resolve(dataUrl);
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}

function showInventoryImagePreview(dataUrl) {
  const preview =
    document.getElementById("invImagePreview");
  const img =
    document.getElementById("invPreviewImg");

  if (!preview || !img) return;

  if (!dataUrl) {
    img.removeAttribute("src");
    preview.style.display = "none";
    return;
  }

  img.src = dataUrl;
  preview.style.display = "block";
}

inventoryImageInput?.addEventListener(
  "change",
  async () => {
    const file = inventoryImageInput.files?.[0];

    if (!file) {
      showInventoryImagePreview(editingImageData);
      return;
    }

    try {
      const imageData =
        await compressInventoryImage(file);

      editingImageData = imageData;
      showInventoryImagePreview(imageData);
    } catch (error) {
      alert(
        "Image could not be prepared.\n\n" +
        (error?.message || "Unknown error")
      );

      inventoryImageInput.value = "";
      showInventoryImagePreview(editingImageData);
    }
  }
);

const importMessage = document.getElementById("importMessage");

let inventoryList = [];
let editingId = null;

const LOW_STOCK_LIMIT = 10;
const NEAR_EXPIRY_DAYS = 90;


/* =========================
   TOTAL PRICE
========================= */

function calculateTotal() {
  const qty = Number(quantity?.value) || 0;
  const price = Number(unitPrice?.value) || 0;
  const total = qty * price;

  if (totalPrice) {
    totalPrice.textContent =
      total.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) + " ETB";
  }

  return total;
}

quantity?.addEventListener("input", calculateTotal);
unitPrice?.addEventListener("input", calculateTotal);


/* =========================
   EXPIRY / STOCK STATUS
========================= */

function getStatus(item) {
  const statuses = [];

  const qty = Number(item.quantity) || 0;

  if (qty <= LOW_STOCK_LIMIT) {
    statuses.push({
      text: "⚠️ Low Stock",
      className: "low-stock"
    });
  }

  const dateString =
    item.expiryDate ||
    item.expiry ||
    "";

  if (dateString) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiryDate = new Date(dateString);
    expiryDate.setHours(0, 0, 0, 0);

    if (!isNaN(expiryDate.getTime())) {
      const days = Math.ceil(
        (expiryDate - today) /
        (1000 * 60 * 60 * 24)
      );

      if (days < 0) {
        statuses.unshift({
          text: "❌ Expired",
          className: "expired"
        });
      } else if (days <= NEAR_EXPIRY_DAYS) {
        statuses.unshift({
          text: "⚠️ Near Expiry",
          className: "expiring"
        });
      }
    }
  }

  if (!statuses.length) {
    statuses.push({
      text: "🟢 Good",
      className: "good"
    });
  }

  return statuses;
}


/* =========================
   PERMANENT MEDICINE -> INVENTORY SYNC
   Creates missing inventory records for medicines
   that already exist in the medicines collection.
========================= */

async function syncMissingMedicineInventory() {
  try {
    const [medicineSnapshot, inventorySnapshot] = await Promise.all([
      getDocs(medicinesCollection),
      getDocs(inventoryCollection)
    ]);

    const inventoryByMedicineId = new Map();

    inventorySnapshot.forEach((inventoryDoc) => {
      const data = inventoryDoc.data();

      if (data.medicineId) {
        inventoryByMedicineId.set(
          String(data.medicineId),
          {
            id: inventoryDoc.id,
            data
          }
        );
      }
    });

    const operations = [];
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;

    medicineSnapshot.forEach((medicineDoc) => {
      const data = medicineDoc.data();
      const medicineId = String(medicineDoc.id);

      const name = String(
        data.medicineName ||
        data.name ||
        ""
      ).trim();

      const batchNumber = String(
        data.batchNumber ||
        data.batch ||
        ""
      ).trim();

      // Do not skip medicines just because batch is empty.
      // The Medicine ID is the permanent link between Medicine and Inventory.
      const safeName = name || "Unnamed Medicine";
      const safeBatch = batchNumber || "";

      const existing =
        inventoryByMedicineId.get(medicineId);

      const qty =
        Number(data.quantity) ||
        Number(existing?.data?.quantity) ||
        0;

      // Never overwrite a real Inventory price with zero/empty data.
      const masterUnitPrice = Number(data.unitPrice) || 0;
      const existingUnitPrice =
        Number(existing?.data?.unitPrice) || 0;

      const unitPrice =
        masterUnitPrice > 0
          ? masterUnitPrice
          : existingUnitPrice;

      const masterTotalPrice = Number(data.totalPrice) || 0;
      const existingTotalPrice =
        Number(existing?.data?.totalPrice) || 0;

      // Always calculate Total Price from Quantity x Unit Price
      // when a valid Unit Price exists.
      const totalPrice =
        masterTotalPrice > 0
          ? masterTotalPrice
          : (
              unitPrice > 0
                ? qty * unitPrice
                : existingTotalPrice
            );

      const expiryDate = String(
        data.expiryDate ||
        data.expiry ||
        ""
      ).trim();

    const inventoryData = {
      medicineId: medicineId,

      medicineName:
        name ||
        existing?.data?.medicineName ||
        existing?.data?.name ||
        "Unnamed Medicine",

      name:
        name ||
        existing?.data?.name ||
        existing?.data?.medicineName ||
        "Unnamed Medicine",

      batch:
        batchNumber ||
        existing?.data?.batchNumber ||
        existing?.data?.batch ||
        "",

      batchNumber:
        batchNumber ||
        existing?.data?.batchNumber ||
        existing?.data?.batch ||
        "",

      quantity: qty,

      dosageForm:
        data.dosageForm ||
        existing?.data?.dosageForm ||
        "",

      strength:
        data.strength ||
        existing?.data?.strength ||
        "",

      unit:
        data.unit ||
        existing?.data?.unit ||
        "",

      expiry:
        expiryDate ||
        existing?.data?.expiryDate ||
        existing?.data?.expiry ||
        "",

      expiryDate:
        expiryDate ||
        existing?.data?.expiryDate ||
        existing?.data?.expiry ||
        "",

      unitPrice: unitPrice,
      totalPrice: totalPrice,

      remark:
        data.remark ||
        existing?.data?.remark ||
        "Synchronized from Medicine List",

      source:
        existing?.data?.source === "excel-import"
          ? "excel-import"
          : data.source === "excel-import"
            ? "excel-import"
            : "medicine-inventory-sync",

      updatedAt: serverTimestamp()
    };

      if (existing) {
        const inventoryRef = doc(
          db,
          "inventory",
          existing.id
        );

        operations.push({
          type: "update",
          ref: inventoryRef,
          data: inventoryData
        });

        updatedCount++;
      } else {
        const inventoryRef = doc(
          collection(db, "inventory")
        );

        operations.push({
          type: "create",
          ref: inventoryRef,
          data: {
            ...inventoryData,
            createdAt: serverTimestamp()
          }
        });

        createdCount++;
      }
    });

    if (!operations.length) {
      console.log(
        "MEDICINE -> INVENTORY RECONCILE: Nothing to update."
      );
      return;
    }

    console.log(
      "========================================"
    );
    console.log(
      "MEDICINE -> INVENTORY PERMANENT RECONCILE"
    );
    console.log(
      "MEDICINES FOUND:",
      medicineSnapshot.size
    );
    console.log(
      "INVENTORY BEFORE:",
      inventorySnapshot.size
    );
    console.log(
      "TO CREATE:",
      createdCount
    );
    console.log(
      "TO UPDATE:",
      updatedCount
    );
    console.log(
      "SKIPPED (missing name/batch):",
      skippedCount
    );
    console.log(
      "========================================"
    );

    const chunkSize = 400;

    for (
      let start = 0;
      start < operations.length;
      start += chunkSize
    ) {
      const chunk =
        operations.slice(
          start,
          start + chunkSize
        );

      const batch = writeBatch(db);

      chunk.forEach((operation) => {
        if (operation.type === "update") {
          batch.update(
            operation.ref,
            operation.data
          );
        } else {
          batch.set(
            operation.ref,
            operation.data
          );
        }
      });

      await batch.commit();
    }

    console.log(
      "========================================"
    );
    console.log(
      "MEDICINE -> INVENTORY RECONCILE COMPLETE"
    );
    console.log(
      "CREATED:",
      createdCount
    );
    console.log(
      "UPDATED:",
      updatedCount
    );
    console.log(
      "SKIPPED:",
      skippedCount
    );
    console.log(
      "========================================"
    );

  } catch (error) {
    console.error(
      "MEDICINE -> INVENTORY RECONCILE ERROR:",
      error
    );
  }
}

/* =========================
   LOAD INVENTORY
========================= */

// Load Inventory immediately.
// Medicine -> Inventory synchronization runs in the background
// so the Inventory List never waits for reconciliation.
onSnapshot(
  inventoryCollection,
  (snapshot) => {

    inventoryList = [];

    console.log("========================================");
    console.log("FIRESTORE INVENTORY SNAPSHOT RECEIVED");
    console.log("INVENTORY DOCUMENT COUNT:", snapshot.size);

    snapshot.forEach((inventoryDoc) => {
      const data = inventoryDoc.data();

      inventoryList.push({
        id: inventoryDoc.id,
        ...data
      });

      console.log("INVENTORY DOC:", inventoryDoc.id, {
        medicineName: data.medicineName || data.name || "",
        batch: data.batchNumber || data.batch || "",
        quantity: data.quantity,
        unit: data.unit || "",
        expiry: data.expiryDate || data.expiry || "",
        source: data.source || ""
      });
    });

    console.log("inventoryList LENGTH:", inventoryList.length);
    console.log("========================================");

    displayInventory();
    updateSummary();
    loadMedicineNames();

    if (!navigator.onLine) {
      setMessage(
        "🟠 Offline mode. Inventory data is available locally."
      );
    }
  },
  (error) => {

    console.error(
      "Inventory loading error:",
      error
    );

    if (table) {
      table.innerHTML = `
        <tr>
          <td colspan="12"
              style="color:red;text-align:center;padding:20px;">
            ❌ Inventory could not be loaded.
            <br>
            <small>${escapeHtml(error.message)}</small>
          </td>
        </tr>
      `;
    }
  }
);

/* =========================
   MEDICINE NAMES
========================= */

async function loadMedicineNames() {

  const datalist =
    document.getElementById(
      "inventoryMedicineNames"
    );

  if (!datalist) return;

  const names = new Set();

  // Load medicine master records
  // from Medicine Registration.
  try {
    const snapshot =
      await getDocs(
        collection(db, "medicines")
      );

    snapshot.forEach((medicineDoc) => {

      const item =
        medicineDoc.data();

      const baseName =
        String(
          item.medicineName ||
          item.name ||
          ""
        ).trim();

      const strength =
        String(
          item.strength || ""
        ).trim();

      const dosageForm =
        String(
          item.dosageForm || ""
        ).trim();

      const alreadyCombined =
        strength &&
        dosageForm &&
        baseName.toLowerCase().includes(
          strength.toLowerCase()
        ) &&
        baseName.toLowerCase().includes(
          dosageForm.toLowerCase()
        );

      const combined =
        alreadyCombined
          ? baseName
          : [
              baseName,
              strength,
              dosageForm
            ]
              .filter(Boolean)
              .join(" ");

      if (combined) {
        names.add(combined);
      }
    });

  } catch (error) {
    console.error(
      "Could not load medicines:",
      error
    );
  }

  // Preserve existing Inventory names too.
  inventoryList.forEach((item) => {

    const name =
      item.medicineName ||
      item.name;

    if (name) {
      names.add(
        String(name).trim()
      );
    }
  });

  datalist.innerHTML = "";

  [...names]
    .sort((a, b) =>
      a.localeCompare(b)
    )
    .forEach((name) => {

      const option =
        document.createElement(
          "option"
        );

      option.value = name;

      datalist.appendChild(
        option
      );
    });
}


/* =========================
   DISPLAY
========================= */

function getInventoryMedicineDisplayName(item) {
  const baseName =
    String(item.medicineName || item.name || "").trim();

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


function displayInventory() {

  if (!table) return;

  const searchValue =
    search?.value
      ?.trim()
      .toLowerCase() || "";

  const filtered =
    inventoryList.filter((item) => {

      const text = [
        item.medicineName,
        item.name,
        item.strength,
        item.dosageForm,
        item.batchNumber,
        item.batch,
        item.remark,
        item.unit
      ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

      return text.includes(searchValue);
    });

  table.innerHTML = "";

  if (!filtered.length) {

    table.innerHTML = `
      <tr>
        <td colspan="12"
            style="text-align:center;padding:25px;">
          📦 No inventory records found.
        </td>
      </tr>
    `;

    return;
  }

  filtered.forEach((item) => {

    const row =
      document.createElement("tr");

    const name =
      getInventoryMedicineDisplayName(item);

    const batchNumber =
      item.batchNumber ||
      item.batch ||
      "-";

    const expiryDate =
      item.expiryDate ||
      item.expiry ||
      "";

    const qty =
      Number(item.quantity) || 0;

    const price =
      Number(item.unitPrice) || 0;

    const total =
      qty * price;

    const statuses =
      getStatus(item);

    const statusHtml =
      statuses
        .map(status =>
          `<span class="${status.className}">
             ${status.text}
           </span>`
        )
        .join("<br>");

    row.innerHTML = `

        <td>
        <strong>${escapeHtml(name)}</strong>
      </td>

      <td>
        ${escapeHtml(batchNumber)}
      </td>

      <td>
        ${escapeHtml(expiryDate || "-")}
      </td>

      <td>
        ${qty.toLocaleString()}
      </td>

      <td>
        ${escapeHtml(item.unit || "-")}
      </td>

      <td>
        ${price.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })} ETB
      </td>

      <td>
        <strong>
          ${total.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          })} ETB
        </strong>
      </td>

      <td>
        ${escapeHtml(item.remark || "-")}
      </td>

      <td>
        ${statusHtml}
      </td>

      <td class="action-cell" style="white-space:nowrap !important; display:table-cell !important;">
  <div style="display:flex !important; flex-direction:row !important; align-items:center !important; gap:6px !important; white-space:nowrap !important;">
    <button
      type="button"
      class="action-small btn-warning editInventory"
      data-id="${escapeHtml(item.id)}"
      style="display:inline-block !important; visibility:visible !important; opacity:1 !important; width:auto !important;">
      ✏️ Edit
    </button>

    <button
      type="button"
      class="action-small btn-danger deleteInventory"
      data-id="${escapeHtml(item.id)}"
      style="display:inline-block !important; visibility:visible !important; opacity:1 !important; width:auto !important; min-width:85px !important; background:#c62828 !important; color:#ffffff !important;">
      🗑️ Delete
    </button>
  </div>
</td>
    `;

    table.appendChild(row);
  });
}


/* =========================
   ESCAPE HTML
========================= */

function escapeHtml(value) {

  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}


/* =========================
   SAVE / UPDATE
========================= */

form?.addEventListener(
  "submit",
  async (event) => {

    event.preventDefault();

    const name =
      medicineName.value.trim();

    const batchNumber =
      batch.value.trim();

    const expiryDate =
      expiry.value;

    const qty =
      Number(quantity.value);

    const unitValue =
      unit.value.trim();

    const price =
      Number(unitPrice.value) || 0;

    const total =
      qty * price;

    const remarkValue =
      remark.value.trim();

    if (!name) {
      alert("Please enter Medicine Name.");
      medicineName.focus();
      return;
    }

    if (!batchNumber) {
      alert("Please enter Batch No.");
      batch.focus();
      return;
    }

    if (!expiryDate) {
      alert("Please select Expiry Date.");
      expiry.focus();
      return;
    }

    if (
      !Number.isFinite(qty) ||
      qty < 0
    ) {
      alert("Please enter a valid Quantity.");
      quantity.focus();
      return;
    }

    if (!unitValue) {
      alert("Please enter Unit.");
      unit.focus();
      return;
    }

    if (
      !Number.isFinite(price) ||
      price < 0
    ) {
      alert("Please enter a valid Unit Price.");
      unitPrice.focus();
      return;
    }

    const saveButton =
      document.getElementById(
        "saveInventoryBtn"
      );

    if (saveButton) {

      saveButton.disabled = true;

      saveButton.textContent =
        editingId
          ? "Updating..."
          : "Saving...";
    }

    try {

      /*
       * Get Strength and Dosage Form
       * automatically from Medicine Registration.
       */
      let selectedStrength = "";
      let selectedDosageForm = "";

      const medicineSnapshot =
        await getDocs(
          collection(db, "medicines")
        );

      medicineSnapshot.forEach(
        (medicineDoc) => {

          const item =
            medicineDoc.data();

          const storedName =
            String(
              item.medicineName ||
              item.name ||
              ""
            ).trim();

          const storedStrength =
            String(
              item.strength || ""
            ).trim();

          const storedDosageForm =
            String(
              item.dosageForm || ""
            ).trim();

          const combined =
            [
              storedName,
              storedStrength,
              storedDosageForm
            ]
              .filter(Boolean)
              .join(" ");

          if (
            name.toLowerCase() ===
              combined.toLowerCase() ||
            name.toLowerCase() ===
              storedName.toLowerCase()
          ) {
            selectedStrength =
              storedStrength;

            selectedDosageForm =
              storedDosageForm;
          }
        }
      );

      /*
       * These fields intentionally preserve
       * the existing inventory data structure.
       * Existing Firestore records are not deleted.
       */

      const existingItem =
        editingId
          ? inventoryList.find(
              (item) => item.id === editingId
            )
          : null;

      const data = {

        medicineName: name,

        name: name,

        strength:
          selectedStrength ||
          String(
            existingItem?.strength || ""
          ).trim(),

        dosageForm:
          selectedDosageForm ||
          String(
            existingItem?.dosageForm || ""
          ).trim(),

        batchNumber: batchNumber,

        batch: batchNumber,

        expiryDate: expiryDate,

        expiry: expiryDate,

        quantity: qty,

        unit: unitValue,

        unitPrice: price,

        totalPrice: total,

        remark: remarkValue,

        updatedAt: serverTimestamp()
      };

      if (editingId) {
    await updateDoc(
      doc(
        db,
        "inventory",
        editingId
      ),
      data
    );

    alert(
      "Inventory record updated successfully."
    );

    } else {

      /*
       * NEW INVENTORY RECEIPT
       * Save Inventory first.
       * Then create a separate Bin Card RECEIVED record.
       */

      data.createdAt = serverTimestamp();

      const inventoryRef = await addDoc(
        inventoryCollection,
        data
      );

      const referenceId =
        "INV-" + inventoryRef.id;

      const now = new Date();

      const transactionDate =
        now.getFullYear() +
        "-" +
        String(now.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(now.getDate()).padStart(2, "0");

      await addDoc(
        binCardCollection,
        {
          referenceId: referenceId,
          inventoryId: inventoryRef.id,

          medicineName: name,
          name: name,

          batchNumber: batchNumber,
          batch: batchNumber,

          date: transactionDate,

          received: qty,
          issued: 0,

          balance: qty,
          quantity: qty,

          unit: unitValue,

          issuedTo: "Pharmacy",
          department: "Pharmacy",

          remark:
            remarkValue ||
            "Initial inventory stock",

          transactionType: "RECEIVED",
          source: "Inventory",

          createdAt:
            new Date().toISOString()
        }
      );

      alert(
        navigator.onLine
          ? "Inventory saved successfully and Bin Card RECEIVED entry created."
          : "Inventory saved offline. Bin Card RECEIVED entry will sync automatically when internet returns."
      );
  }

  resetForm();

    } catch (error) {

      console.error(
        "Inventory save error:",
        error
      );

      alert(
        "INVENTORY SAVE ERROR\n\n" +
        "Code: " +
        (error?.code || "none") +
        "\n\nMessage: " +
        (error?.message ||
          "Unknown error")
      );

    } finally {

      if (saveButton) {

        saveButton.disabled = false;

        saveButton.textContent =
          "💾 Save Inventory";
      }
    }
  }
);


/* =========================
   EDIT / DELETE BUTTONS
========================= */

table?.addEventListener(
  "click",
  async (event) => {

    const editButton =
      event.target.closest(
        ".editInventory"
      );

    const deleteButton =
      event.target.closest(
        ".deleteInventory"
      );

    if (editButton) {

      editInventory(
        editButton.dataset.id
      );

      return;
    }

    if (deleteButton) {

      await deleteInventory(
        deleteButton.dataset.id
      );
    }
  }
);


/* =========================
   EDIT
========================= */

function editInventory(id) {

  const item =
    inventoryList.find(
      record => record.id === id
    );

  if (!item) return;

  editingId = id;

  editingImageData = item.imageData || "";
  showInventoryImagePreview(editingImageData);

  if (inventoryImageInput) {
    inventoryImageInput.value = "";
  }

  medicineName.value =
    item.medicineName ||
    item.name ||
    "";

  batch.value =
    item.batchNumber ||
    item.batch ||
    "";

  expiry.value =
    item.expiryDate ||
    item.expiry ||
    "";

  quantity.value =
    item.quantity ?? "";

  unit.value =
    item.unit || "";

  unitPrice.value =
    item.unitPrice ?? 0;

  remark.value =
    item.remark || "";

  calculateTotal();

  const saveButton =
    document.getElementById(
      "saveInventoryBtn"
    );

  if (saveButton) {
    saveButton.textContent =
      "💾 Update Inventory";
  }

  document
    .getElementById(
      "inventoryFormSection"
    )
    ?.scrollIntoView({
      behavior: "smooth"
    });
}


/* =========================
   DELETE
========================= */

async function deleteInventory(id) {
  const item =
    inventoryList.find(
      record => record.id === id
    );

  if (!item) return;

  const name =
    item.medicineName ||
    item.name ||
    "this medicine";

  const batchNo =
    item.batchNumber ||
    item.batch ||
    "-";

  const confirmed = confirm(
    `Delete this inventory record?\n\n` +
    `Medicine: ${name}\n` +
    `Batch No.: ${batchNo}\n\n` +
    `This will delete the Inventory record only.`
  );

  if (!confirmed) return;

  try {
    await deleteDoc(
      doc(
        db,
        "inventory",
        id
      )
    );

    alert(
      "Inventory record deleted successfully."
    );
  } catch (error) {
    console.error(
      "Inventory delete error:",
      error
    );

    alert(
      "INVENTORY DELETE ERROR\n\n" +
      "Code: " +
      (error?.code || "none") +
      "\n\nMessage: " +
      (error?.message || "Unknown error")
    );
  }
}

/* =========================
   RESET
========================= */

function resetForm() {

  editingId = null;

  form?.reset();

  unitPrice.value = "0";

  calculateTotal();

  const saveButton =
    document.getElementById(
      "saveInventoryBtn"
    );

  if (saveButton) {
    saveButton.textContent =
      "💾 Save Inventory";
  }
}


/* =========================
   CLEAR
========================= */

document
  .getElementById(
    "clearInventoryBtn"
  )
  ?.addEventListener(
    "click",
    resetForm
  );


document
  .getElementById(
    "newInventoryBtn"
  )
  ?.addEventListener(
    "click",
    resetForm
  );


/* =========================
   SEARCH
========================= */

search?.addEventListener(
  "input",
  displayInventory
);


/* =========================
   SUMMARY
========================= */

function updateSummary() {

  const totalMedicines =
    inventoryList.length;

  const totalQuantity =
    inventoryList.reduce(
      (sum, item) =>
        sum +
        (Number(item.quantity) || 0),
      0
    );

  const totalValue =
    inventoryList.reduce(
      (sum, item) => {

        const qty =
          Number(item.quantity) || 0;

        const price =
          Number(item.unitPrice) || 0;

        return sum + qty * price;

      },
      0
    );

  const expired =
    inventoryList.filter(
      item => {

        const date =
          item.expiryDate ||
          item.expiry;

        if (!date) return false;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const expiryDate =
          new Date(date);

        expiryDate.setHours(0, 0, 0, 0);

        return (
          !isNaN(expiryDate.getTime()) &&
          expiryDate < today
        );
      }
    ).length;

  const nearExpiry =
    inventoryList.filter(
      item => {

        const date =
          item.expiryDate ||
          item.expiry;

        if (!date) return false;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const expiryDate =
          new Date(date);

        expiryDate.setHours(0, 0, 0, 0);

        const days =
          Math.ceil(
            (expiryDate - today) /
            (1000 * 60 * 60 * 24)
          );

        return (
          days >= 0 &&
          days <= NEAR_EXPIRY_DAYS
        );
      }
    ).length;

  const lowStock =
    inventoryList.filter(
      item =>
        (Number(item.quantity) || 0) <=
        LOW_STOCK_LIMIT
    ).length;

  setText(
    "totalMedicines",
    totalMedicines
  );

  setText(
    "totalQuantity",
    totalQuantity.toLocaleString()
  );

  setText(
    "totalValue",
    totalValue.toLocaleString(
      "en-US",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }
    ) + " ETB"
  );

  setText(
    "expiredCount",
    expired
  );

  setText(
    "nearExpiryCount",
    nearExpiry
  );

  setText(
    "lowStockCount",
    lowStock
  );
}


/* =========================
   EXCEL EXPORT
========================= */

document
  .getElementById(
    "exportExcelBtn"
  )
  ?.addEventListener(
    "click",
    () => {

      if (!inventoryList.length) {

        alert(
          "There is no inventory data to export."
        );

        return;
      }

      if (
        typeof XLSX === "undefined"
      ) {

        alert(
          "Excel export library is not loaded. Please connect to the internet and try again."
        );

        return;
      }

      const rows =
        inventoryList.map(item => {

          const qty =
            Number(item.quantity) || 0;

          const price =
            Number(item.unitPrice) || 0;

          const total =
            qty * price;

          const expiryDate =
            item.expiryDate ||
            item.expiry ||
            "";

          const status =
            getStatus(item)
              .map(s => s.text)
              .join(" / ");

          return {
            "Medicine Name":
              item.medicineName ||
              item.name ||
              "",

            "Batch No.":
              item.batchNumber ||
              item.batch ||
              "",

            "Expiry Date":
              expiryDate,

            "Quantity":
              qty,

            "Unit":
              item.unit || "",

            "Unit Price":
              price,

            "Total Price":
              total,

            "Remark":
              item.remark || "",

            "Status":
              status
          };
        });

      const worksheet =
        XLSX.utils.json_to_sheet(rows);

      const workbook =
        XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Inventory"
      );

      worksheet["!cols"] = [
        { wch: 25 },
        { wch: 15 },
        { wch: 15 },
        { wch: 12 },
        { wch: 12 },
        { wch: 15 },
        { wch: 15 },
        { wch: 30 },
        { wch: 25 }
      ];

      const date =
        new Date()
          .toISOString()
          .slice(0, 10);

      XLSX.writeFile(
        workbook,
        `medicine-inventory-${date}.xlsx`
      );
    }
  );


/* =========================
   PRINT / REPORT
========================= */

document
  .getElementById(
    "printBtn"
  )
  ?.addEventListener(
    "click",
    () => {

      window.print();
    }
  );


/* =========================
   ONLINE / OFFLINE
========================= */

function setMessage(message) {

  if (importMessage) {
    importMessage.textContent =
      message;
  }
}

window.addEventListener(
  "online",
  () => {

    setMessage(
      "🟢 Internet connected. Offline inventory changes will sync automatically."
    );
  }
);

window.addEventListener(
  "offline",
  () => {

    setMessage(
      "🟠 Offline mode. Inventory records are saved locally and will sync automatically when internet returns."
    );
  }
);


/* =========================
   HELPERS
========================= */

function setText(id, value) {

  const element =
    document.getElementById(id);

  if (element) {
    element.textContent =
      String(value);
  }
}


calculateTotal();
updateSummary();


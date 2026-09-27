console.log("MEDICINE.JS STARTED");

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  serverTimestamp,
  writeBatch
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


const table =
  document.getElementById(
    "medicineTableBody"
  );

const searchInput =
  document.getElementById(
    "medicineSearch"
  );

const stockFilter =
  document.getElementById(
    "stockFilter"
  );

const addForm =
  document.getElementById(
    "medicineForm"
  );


let medicinesList = [];


/* =========================================================
   NORMAL MEDICINE LIST
   ========================================================= */

function getExpiryStatus(expiryDate) {

  if (!expiryDate) {
    return {
      text: "No Expiry",
      className: "status-good"
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry =
    new Date(expiryDate);

  expiry.setHours(0, 0, 0, 0);

  if (isNaN(expiry.getTime())) {
    return {
      text: "No Expiry",
      className: "status-good"
    };
  }

  const days =
    Math.ceil(
      (expiry - today) /
      (1000 * 60 * 60 * 24)
    );

  if (days < 0) {
    return {
      text: "❌ Expired",
      className: "status-expired"
    };
  }

  if (days <= 90) {
    return {
      text: "⚠️ Expiring Soon",
      className: "status-warning"
    };
  }

  return {
    text: "🟢 Good",
    className: "status-good"
  };
}


function getStockStatus(quantity) {

  const qty =
    Number(quantity) || 0;

  if (qty <= 0) {
    return {
      text: "Out of Stock",
      filter: "out-of-stock",
      className: "stock-out"
    };
  }

  if (qty <= 10) {
    return {
      text: "Low Stock",
      filter: "low-stock",
      className: "stock-low"
    };
  }

  return {
    text: "Good",
    filter: "good",
    className: "stock-good"
  };
}


function escapeHtml(value) {

  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}


function initMedicineList() {

  onSnapshot(
    collection(db, "medicines"),

    (snapshot) => {

      console.log("MEDICINES SNAPSHOT SIZE:", snapshot.size);
      medicinesList = [];

      snapshot.forEach(
        (medDoc) => {

          medicinesList.push({
            id: medDoc.id,
            ...medDoc.data()
          });

        }
      );

      displayMedicines(
        medicinesList
      );

    },

    (error) => {

      console.error(
        "Medicine loading error:",
        error
      );

      if (table) {

        table.innerHTML = `
          <tr>
            <td colspan="8"
                style="color:red;text-align:center;padding:20px;">
              ❌ የመድኃኒት መረጃ መጫን አልተቻለም
              <br>
              <small>${escapeHtml(error.message)}</small>
            </td>
          </tr>
        `;

      }

    }
  );

}


function displayMedicines(list) {

  if (!table) return;

  table.innerHTML = "";
  // Sort medicines alphabetically by Medicine Name (A → Z)
  list = [...(list || [])].sort((a, b) => {
    const nameA = String(a.name || a.medicineName || "").trim();
    const nameB = String(b.name || b.medicineName || "").trim();

    return nameA.localeCompare(nameB, undefined, {
      sensitivity: "base",
      numeric: true
    });
  });


  if (!list || list.length === 0) {

    table.innerHTML = `
      <tr>
        <td colspan="8"
            style="text-align:center;padding:25px;">
          📦 ምንም የተመዘገበ መድኃኒት አልተገኘም።
        </td>
      </tr>
    `;

    return;
  }


  list.forEach((med) => {

    const row =
      document.createElement("tr");

    const name =
      med.name ||
      med.medicineName ||
      "-";

    const batch =
      med.batch ||
      med.batchNumber ||
      "-";

    const quantity =
      Number(med.quantity) || 0;

    const unit =
      med.unit || "-";

    const expiryDate =
      med.expiryDate ||
      med.expiry ||
      "";

    const expiryStatus =
      getExpiryStatus(
        expiryDate
      );


    let quantityHTML =
      `<span class="quantity-good">${quantity}</span>`;

    if (quantity <= 0) {

      quantityHTML =
        `<span class="quantity-out">0</span>`;

    } else if (quantity <= 10) {

      quantityHTML =
        `<span class="quantity-low">${quantity}</span>`;

    }


    row.innerHTML = `
      <td class="medicine-name-cell">
        <strong>${escapeHtml(name)}</strong>
      </td>

      <td>
        <span class="batch-cell">
          ${escapeHtml(batch)}
        </span>
      </td>

      <td class="quantity-cell">
        ${quantityHTML}
      </td>

      <td>
        ${escapeHtml(unit)}
      </td>

      <td>
        ${escapeHtml(expiryDate || "-")}
      </td>

      <td>
        <span class="medicine-status ${expiryStatus.className}">
          ${expiryStatus.text}
        </span>
      </td>

      <td>
        <button
          type="button"
          class="action-btn deleteMed"
          data-id="${escapeHtml(med.id)}">
          🗑️ Delete
        </button>
      </td>

      <td>
        <button
          type="button"
          class="action-btn editMed"
          data-id="${escapeHtml(med.id)}">
          ✏️ Edit
        </button>
      </td>
    `;

    table.appendChild(row);

  });

}


async function editMedicine(id) {

  const med =
    medicinesList.find(
      item => item.id === id
    );

  if (!med) return;


  const name =
    prompt(
      "Medicine Name:",
      med.name ||
      med.medicineName ||
      ""
    );

  if (name === null) return;


  const batch =
    prompt(
      "Batch Number:",
      med.batch ||
      med.batchNumber ||
      ""
    );

  if (batch === null) return;


  const quantityStr =
    prompt(
      "Quantity:",
      med.quantity || 0
    );

  if (quantityStr === null) return;


  const unit =
    prompt(
      "Unit:",
      med.unit || ""
    );

  if (unit === null) return;


  const expiryDate =
    prompt(
      "Expiry Date (YYYY-MM-DD):",
      med.expiryDate ||
      med.expiry ||
      ""
    );

  if (expiryDate === null) return;


  try {

    await updateDoc(
      doc(
        db,
        "medicines",
        id
      ),
      {
        name: name.trim(),
        medicineName: name.trim(),
        batch: batch.trim(),
        batchNumber: batch.trim(),
        quantity:
          Number(quantityStr) || 0,
        unit: unit.trim(),
        expiryDate:
          expiryDate.trim()
      }
    );

    alert(
      "የመድኃኒቱ መረጃ በትክክል ተስተካክሏል!"
    );

  } catch (error) {

    console.error(
      "Edit medicine error:",
      error
    );

    alert(
      "ማስተካከል አልተቻለም: " +
      error.message
    );

  }

}


async function deleteMedicine(id) {

  if (
    !confirm(
      "እርግጠኛ ነዎት? ይህን መድኃኒት ከስቶክ መሰረዝ ይፈልጋሉ?"
    )
  ) {
    return;
  }


  try {

    await deleteDoc(
      doc(
        db,
        "medicines",
        id
      )
    );

    alert(
      "መድኃኒቱ ተሰርዟል!"
    );

  } catch (error) {

    console.error(
      "Delete medicine error:",
      error
    );

    alert(
      "መሰረዝ አልተቻለም: " +
      error.message
    );

  }

}


if (table) {

  table.addEventListener(
    "click",
    async (event) => {

      const deleteButton =
        event.target.closest(
          ".deleteMed"
        );

      const editButton =
        event.target.closest(
          ".editMed"
        );


      if (deleteButton) {

        const id =
          deleteButton.dataset.id;

        if (!id) {
          alert(
            "Medicine ID not found."
          );
          return;
        }

        await deleteMedicine(id);
        return;
      }


      if (editButton) {

        const id =
          editButton.dataset.id;

        if (!id) {
          alert(
            "Medicine ID not found."
          );
          return;
        }

        await editMedicine(id);
        return;
      }

    }
  );

}


function filterMedicines() {

  const searchValue =
    searchInput
      ? searchInput.value
          .trim()
          .toLowerCase()
      : "";

  const stockValue =
    stockFilter
      ? stockFilter.value
      : "all";


  const filtered =
    medicinesList.filter(
      (med) => {

        const name =
          String(
            med.name ||
            med.medicineName ||
            ""
          ).toLowerCase();

        const batch =
          String(
            med.batch ||
            med.batchNumber ||
            ""
          ).toLowerCase();

        const category =
          String(
            med.category || ""
          ).toLowerCase();

        const quantity =
          Number(
            med.quantity
          ) || 0;

        const stockStatus =
          getStockStatus(
            quantity
          );


        const matchesSearch =
          !searchValue ||
          name.includes(
            searchValue
          ) ||
          batch.includes(
            searchValue
          ) ||
          category.includes(
            searchValue
          );


        const matchesStock =
          stockValue === "all" ||
          stockStatus.filter ===
            stockValue;


        return (
          matchesSearch &&
          matchesStock
        );

      }
    );


  displayMedicines(
    filtered
  );

}


if (searchInput) {

  searchInput.addEventListener(
    "input",
    filterMedicines
  );

}


if (stockFilter) {

  stockFilter.addEventListener(
    "change",
    filterMedicines
  );

}



/* =========================================================
   MEDICINE FORM OPTIONS
   ========================================================= */

const dosageFormField =
  document.getElementById("dosageForm");

const strengthField =
  document.getElementById("strength");

if (dosageFormField) {
  const dosageForms = [
    "Tablet",
    "Capsule",
    "Syrup",
    "Suspension",
    "Solution",
    "Injection",
    "Vial",
    "Ampoule",
    "Cream",
    "Ointment",
    "Gel",
    "Drops",
    "Inhaler",
    "Suppository",
    "Powder",
    "Other"
  ];

  dosageForms.forEach((value) => {
    const option =
      document.createElement("option");

    option.value = value;
    option.textContent = value;

    dosageFormField.appendChild(option);
  });
}

if (strengthField) {
  const strengths = [
    "5 mg",
    "10 mg",
    "20 mg",
    "25 mg",
    "40 mg",
    "50 mg",
    "100 mg",
    "250 mg",
    "500 mg",
    "1 g",
    "5 mg/5 mL",
    "10 mg/5 mL",
    "20 mg/5 mL",
    "Other"
  ];

  strengths.forEach((value) => {
    const option =
      document.createElement("option");

    option.value = value;
    option.textContent = value;

    strengthField.appendChild(option);
  });
}

/* =========================================================
   MANUAL MEDICINE SAVE
   ========================================================= */

if (addForm) {

  addForm.addEventListener(
    "submit",
    async function (event) {

      event.preventDefault();

      const imageFile =
        document.getElementById("medicineImage")?.files?.[0];

      /*
       * If an image/screenshot was selected,
       * Save Medicine will read the image with OCR
       * and save the detected medicines directly
       * into the Medicine List.
       */
      if (imageFile) {

        const saveButton =
          addForm.querySelector(
            'button[type="submit"]'
          );

        if (saveButton) {
          saveButton.disabled = true;
          saveButton.textContent =
            "⏳ Reading Image...";
        }

        try {

          if (ocrProgress) {
            ocrProgress.textContent =
              "⏳ Reading screenshot/image...";
          }

          const result =
            await Tesseract.recognize(
              imageFile,
              "eng",
              {
                logger: function (info) {

                  if (
                    ocrProgress &&
                    typeof info.progress === "number"
                  ) {

                    const percent =
                      Math.round(
                        info.progress * 100
                      );

                    ocrProgress.textContent =
                      `⏳ Reading image... ${percent}%`;
                  }
                }
              }
            );

          const text =
            result?.data?.text || "";

          if (ocrRawText) {
            ocrRawText.value = text;
          }

          const detectedRows =
            buildOcrRows(text);

          if (!detectedRows.length) {

            alert(
              "በምስሉ ውስጥ Medicine መረጃ አልተገኘም።\n\n" +
              "እባክዎ screenshot/image ግልጽ መሆኑን ያረጋግጡ።"
            );

            if (ocrProgress) {
              ocrProgress.textContent =
                "❌ No medicine information detected.";
            }

            return;
          }

          ocrRows = detectedRows;
          renderOcrRows();

          /*
           * Save the OCR rows directly to Firestore.
           * No need to press Save All Medicines.
           */
          let saved = 0;
          let failed = 0;

          for (const row of ocrRows) {

            const name =
              String(row.name || "").trim();

            const quantity =
              Number(row.quantity || 0);

            if (!name || quantity < 1) {
              failed++;
              continue;
            }

            try {

              await addDoc(
                collection(
                  db,
                  "medicines"
                ),
                {
                  name: name,

                  medicineName: name,

                  batch:
                    String(
                      row.batch || ""
                    ).trim(),

                  batchNumber:
                    String(
                      row.batch || ""
                    ).trim(),

                  quantity: quantity,

                  dosageForm:
                    String(
                      row.dosageForm || ""
                    ).trim(),

                  strength:
                    String(
                      row.strength || ""
                    ).trim(),

                  unit:
                    String(
                      row.unit ||
                      row.dosageForm ||
                      ""
                    ).trim(),

                  expiry:
                    String(
                      row.expiry || ""
                    ).trim(),

                  expiryDate:
                    String(
                      row.expiry || ""
                    ).trim(),

                  source: "photo-ocr",

                  createdAt:
                    serverTimestamp()
                }
              );

              saved++;

            } catch (error) {

              console.error(
                "Photo medicine save failed:",
                error
              );

              failed++;
            }
          }

          if (saved > 0) {

            alert(
              `✅ ${saved} Medicine በMedicine List ውስጥ ገብቷል።` +
              (failed
                ? `\n⚠️ Failed: ${failed}`
                : "")
            );

          } else {

            alert(
              "❌ Medicine ማስቀመጥ አልተቻለም።"
            );
          }

          if (ocrProgress) {

            ocrProgress.textContent =
              navigator.onLine
                ? "🟢 Saved to Medicine List."
                : "🟠 Saved locally. It will sync when internet returns.";
          }

          ocrRows = [];
          renderOcrRows();

          if (ocrRawText) {
            ocrRawText.value = "";
          }

          if (medicineImage) {
            medicineImage.value = "";
          }

          if (ocrPreview) {
            ocrPreview.style.display =
              "none";
          }

          addForm.reset();

          const unitField =
            document.getElementById(
              "unit"
            );

          if (unitField) {
            unitField.value = "";
          }

        } catch (error) {

          console.error(
            "Photo OCR save error:",
            error
          );

          alert(
            "PHOTO SAVE ERROR\n\n" +
            "Code: " +
            (error?.code || "none") +
            "\n" +
            "Message: " +
            (error?.message || "Unknown error")
          );

        } finally {

          if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent =
              "Save Medicine";
          }
        }

        return;
      }

      /*
       * Normal manual Medicine Save
       * when no image is selected.
       */

      const medicineName =
        document.getElementById(
          "medicineName"
        )?.value.trim();

      const batchNumber =
        document.getElementById(
          "batchNumber"
        )?.value.trim();

      const quantity =
        Number(
          document.getElementById(
            "quantity"
          )?.value
        );

      const dosageForm =
        document.getElementById(
          "dosageForm"
        )?.value.trim();

      const strength =
        document.getElementById(
          "strength"
        )?.value.trim();

      const unit =
        document.getElementById(
          "unit"
        )?.value.trim();

      // Combine medicine name + strength + dosage form
      // Example: Paracetamol 500 mg Tablet
      const combinedMedicineName =
        [medicineName, strength, dosageForm]
          .filter(Boolean)
          .join(" ");

      const expiryDate =
        document.getElementById(
          "expiryDate"
        )?.value;

      const unitPrice =
        Number(
          document.getElementById(
            "unitPrice"
          )?.value
        ) || 0;

      const totalPrice =
        quantity * unitPrice;

      const remark =
        document.getElementById(
          "remark"
        )?.value.trim() || "";

      const totalPriceField =
        document.getElementById(
          "totalPrice"
        );

      if (totalPriceField) {
        totalPriceField.value =
          totalPrice.toFixed(2);
      }

      if (
        !medicineName ||
        !batchNumber ||
        !quantity ||
        quantity < 1 ||
        !dosageForm ||
        !strength ||
        !unit ||
        !expiryDate
      ) {

        alert(
          "Please fill all required medicine information."
        );

        return;
      }

      const saveButton =
        addForm.querySelector(
          'button[type="submit"]'
        );

      if (saveButton) {

        saveButton.disabled = true;

        saveButton.textContent =
          "Saving...";
      }

      try {

        /*
         * ONE SAVE:
         * Medicine Master + Initial Inventory + Bin Card
         * are created together using one Firestore batch.
         */

        const batchWrite = writeBatch(db);

        // Medicine Master
        const medicineRef = doc(
          collection(db, "medicines")
        );

        // Initial Inventory
        const inventoryRef = doc(
          collection(db, "inventory")
        );

        // Initial Bin Card transaction
        const binCardRef = doc(
          collection(db, "binCard")
        );

        const inventoryRemark =
          "Initial stock from Medicine Registration";

        const now = new Date();

        const transactionDate =
          now.getFullYear() +
          "-" +
          String(
            now.getMonth() + 1
          ).padStart(2, "0") +
          "-" +
          String(
            now.getDate()
          ).padStart(2, "0");

        // 1. Medicine Master
        batchWrite.set(
          medicineRef,
          {
            name:
              combinedMedicineName,

            medicineName:
              combinedMedicineName,

            batch:
              batchNumber,

            batchNumber:
              batchNumber,

            quantity:
              quantity,

            dosageForm:
              dosageForm,

            strength:
              strength,

            unit:
              unit,

            expiry:
              expiryDate,

            expiryDate:
              expiryDate,

            unitPrice:
              unitPrice,

            totalPrice:
              totalPrice,

            remark:
              remark,

            medicineId:
              medicineRef.id,

            createdAt:
              serverTimestamp(),

            updatedAt:
              serverTimestamp()
          }
        );

        // 2. Inventory
        batchWrite.set(
          inventoryRef,
          {
            medicineId:
              medicineRef.id,

            medicineName:
              combinedMedicineName,

            name:
              combinedMedicineName,

            dosageForm:
              dosageForm,

            strength:
              strength,

            batchNumber:
              batchNumber,

            batch:
              batchNumber,

            expiryDate:
              expiryDate,

            expiry:
              expiryDate,

            quantity:
              quantity,

            unit:
              unit,

            unitPrice:
              unitPrice,

            totalPrice:
              totalPrice,

            remark:
              remark || inventoryRemark,

            createdAt:
              serverTimestamp(),

            updatedAt:
              serverTimestamp()
          }
        );

        // 3. Bin Card - RECEIVED
        batchWrite.set(
          binCardRef,
          {
            referenceId:
              "INV-" +
              inventoryRef.id,

            medicineId:
              medicineRef.id,

            inventoryId:
              inventoryRef.id,

            medicineName:
              combinedMedicineName,

            name:
              combinedMedicineName,

            batchNumber:
              batchNumber,

            batch:
              batchNumber,

            date:
              transactionDate,

            received:
              quantity,

            issued:
              0,

            balance:
              quantity,

            quantity:
              quantity,

            unit:
              unit,

            issuedTo:
              "Pharmacy",

            department:
              "Pharmacy",

            remark:
              inventoryRemark,

            transactionType:
              "RECEIVED",

            source:
              "Medicine Registration",

            createdAt:
              new Date().toISOString()
          }
        );

        await batchWrite.commit();

        alert(
          navigator.onLine
            ? "Medicine, Inventory and Bin Card saved successfully."
            : "Medicine, Inventory and Bin Card saved offline. They will sync automatically when internet returns."
        );

        addForm.reset();

        const unitField =
          document.getElementById(
            "unit"
          );

        if (unitField) {
          unitField.value = "";
        }

      } catch (error) {

        console.error(
          "Medicine save error:",
          error
        );

        alert(
          "SAVE ERROR\n\n" +
          "Code: " +
          (error?.code || "none") +
          "\n" +
          "Name: " +
          (error?.name || "none") +
          "\n" +
          "Message: " +
          (error?.message || "Unknown error")
        );

      } finally {

        if (saveButton) {

          saveButton.disabled = false;

          saveButton.textContent =
            "Save Medicine";
        }
      }
    }
  );
}

/* =========================================================
   OCR SECTION
   ========================================================= */

const medicineImage =
  document.getElementById(
    "medicineImage"
  );

const medicinePreview =
  document.getElementById(
    "medicinePreviewImg"
  );

const ocrPreview =
  document.getElementById(
    "ocrPreview"
  );

const readPhotoBtn =
  document.getElementById(
    "readMedicinePhotoBtn"
  );

const saveOcrBtn =
  document.getElementById(
    "saveOcrMedicinesBtn"
  );

const clearOcrBtn =
  document.getElementById(
    "clearOcrBtn"
  );

const ocrProgress =
  document.getElementById(
    "ocrProgress"
  );

const ocrRawText =
  document.getElementById(
    "ocrRawText"
  );

const ocrTable =
  document.getElementById(
    "ocrMedicineTable"
  );

const ocrTableBody =
  document.getElementById(
    "ocrMedicineTableBody"
  );


let ocrRows = [];


/* Show selected image */

medicineImage?.addEventListener(
  "change",
  () => {

    const file =
      medicineImage.files?.[0];

    if (!file) {

      if (ocrPreview) {
        ocrPreview.style.display =
          "none";
      }

      return;
    }


    const url =
      URL.createObjectURL(
        file
      );


    if (medicinePreview) {
      medicinePreview.src = url;
    }


    if (ocrPreview) {
      ocrPreview.style.display =
        "block";
    }

  }
);


/* Normalize OCR text */

function cleanOcrText(text) {

  return String(text || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

}


/*
 * Try to find common values from an OCR line.
 */

function findQuantity(text) {

  const match =
    String(text).match(
      /\b(\d{1,7})\b/
    );

  return match
    ? match[1]
    : "";

}


function findBatch(text) {

  const match =
    String(text).match(
      /(?:batch|batch\s*no|bn|lot)\s*[:#-]?\s*([A-Z0-9][A-Z0-9\/._-]{2,})/i
    );

  return match
    ? match[1]
    : "";

}


function findExpiry(text) {

  const match =
    String(text).match(
      /(?:exp|expiry|expires|use\s*before)\s*[:#-]?\s*(\d{4}[-\/]\d{1,2}[-\/]\d{1,2}|\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}|\d{1,2}[-\/]\d{4}|\d{1,2}\/\d{2})/i
    );

  if (!match) return "";

  return normalizeDate(
    match[1]
  );

}


function normalizeDate(value) {

  const text =
    String(value || "")
      .trim()
      .replace(/\./g, "/")
      .replace(/-/g, "/");


  let match;


  match =
    text.match(
      /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/
    );

  if (match) {

    return (
      match[1] +
      "-" +
      String(match[2]).padStart(2, "0") +
      "-" +
      String(match[3]).padStart(2, "0")
    );

  }


  match =
    text.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
    );

  if (match) {

    return (
      match[3] +
      "-" +
      String(match[2]).padStart(2, "0") +
      "-" +
      String(match[1]).padStart(2, "0")
    );

  }


  match =
    text.match(
      /^(\d{1,2})\/(\d{4})$/
    );

  if (match) {

    return (
      match[2] +
      "-" +
      String(match[1]).padStart(2, "0") +
      "-01"
    );

  }


  return "";

}


/*
 * Build editable OCR rows.
 *
 * The OCR result may be a normal table or a simple
 * list. Each useful line becomes one editable medicine row.
 */

function buildOcrRows(text) {

  const lines =
    cleanOcrText(text)
      .split("\n")
      .map(
        line =>
          line.trim()
      )
      .filter(
        line =>
          line.length >= 2
      );


  const ignored =
    new Set([
      "medicine",
      "medicine name",
      "name",
      "batch",
      "batch no",
      "batch number",
      "quantity",
      "qty",
      "unit",
      "strength",
      "expiry",
      "expiry date",
      "dosage form"
    ]);


  const rows = [];


  for (const line of lines) {

    const lower =
      line
        .toLowerCase()
        .replace(/[:#]/g, "")
        .trim();


    if (ignored.has(lower)) {
      continue;
    }


    if (
      lower.includes(
        "pharmacy management"
      ) &&
      line.length < 40
    ) {
      continue;
    }


    /*
     * If OCR detects a table row using tabs,
     * split it into columns.
     */

    const parts =
      line
        .split(/\t+|\s{2,}/)
        .map(
          part =>
            part.trim()
        )
        .filter(Boolean);


    let name = line;
    let batch = "";
    let quantity = "";
    let dosageForm = "";
    let strength = "";
    let unit = "";
    let expiry = "";


    if (parts.length >= 2) {

      name =
        parts[0];

      for (
        let i = 1;
        i < parts.length;
        i++
      ) {

        const part =
          parts[i];


        if (
          !quantity &&
          /^\d{1,7}$/.test(part)
        ) {
          quantity = part;
          continue;
        }


        if (
          !expiry &&
          /(?:\d{1,4}[\/-]){1,2}\d{1,4}/.test(part)
        ) {

          expiry =
            normalizeDate(part);

          continue;

        }


        if (
          !batch &&
          /^[A-Z0-9][A-Z0-9\/._-]{2,}$/i.test(part)
        ) {

          batch = part;
          continue;

        }


        if (!strength &&
            /\d+\s*(mg|g|mcg|ml|iu|%)\b/i.test(part)) {

          strength = part;
          continue;

        }


        if (!unit &&
            /^(tab|tablet|cap|capsule|vial|amp|ampoule|bottle|syrup|tube|sachet|inj|injection)$/i.test(part)) {

          unit = part;
          continue;

        }


        if (!dosageForm &&
            /tablet|capsule|vial|ampoule|syrup|injection|cream|ointment|solution|suspension|drops/i.test(part)) {

          dosageForm = part;
          continue;

        }

      }

    }


    if (!batch) {
      batch =
        findBatch(line);
    }


    if (!quantity) {
      quantity =
        findQuantity(line);
    }


    if (!expiry) {
      expiry =
        findExpiry(line);
    }


    if (!strength) {

      const strengthMatch =
        line.match(
          /\b\d+(?:\.\d+)?\s*(?:mg|g|mcg|ml|iu|%)\b/i
        );

      if (strengthMatch) {
        strength =
          strengthMatch[0];
      }

    }


    /*
     * Do not create useless rows from very short
     * headings/numbers.
     */

    if (
      name.length < 2 ||
      /^\d+$/.test(name)
    ) {
      continue;
    }


    rows.push({
      name,
      batch,
      quantity,
      dosageForm,
      strength,
      unit,
      expiry
    });


    /*
     * User requirement: support 1–20 medicines
     * from one page.
     */
    if (rows.length >= 20) {
      break;
    }

  }


  return rows;

}


/* Draw editable OCR table */

function renderOcrRows() {

  if (!ocrTableBody) return;


  ocrTableBody.innerHTML = "";


  ocrRows.forEach(
    (row, index) => {

      const tr =
        document.createElement(
          "tr"
        );


      tr.innerHTML = `

        <td>
          ${index + 1}
        </td>

        <td>
          <input
            data-field="name"
            data-index="${index}"
            value="${escapeHtml(row.name)}"
            placeholder="Medicine Name">
        </td>

        <td>
          <input
            data-field="batch"
            data-index="${index}"
            value="${escapeHtml(row.batch)}"
            placeholder="Batch">
        </td>

        <td>
          <input
            data-field="quantity"
            data-index="${index}"
            value="${escapeHtml(row.quantity)}"
            type="number"
            min="1"
            placeholder="Qty">
        </td>

        <td>
          <input
            data-field="dosageForm"
            data-index="${index}"
            value="${escapeHtml(row.dosageForm)}"
            placeholder="Tablet">
        </td>

        <td>
          <input
            data-field="strength"
            data-index="${index}"
            value="${escapeHtml(row.strength)}"
            placeholder="500 mg">
        </td>

        <td>
          <input
            data-field="unit"
            data-index="${index}"
            value="${escapeHtml(row.unit)}"
            placeholder="Tab">
        </td>

        <td>
          <input
            data-field="expiry"
            data-index="${index}"
            value="${escapeHtml(row.expiry)}"
            type="date">
        </td>

        <td>
          <button
            type="button"
            class="ocr-remove-btn"
            data-remove-index="${index}">
            Remove
          </button>
        </td>

      `;


      ocrTableBody.appendChild(
        tr
      );

    }
  );


  if (ocrTable) {

    ocrTable.style.display =
      ocrRows.length
        ? "table"
        : "none";

  }


  if (saveOcrBtn) {

    saveOcrBtn.style.display =
      ocrRows.length
        ? "inline-block"
        : "none";

  }

}


/* Update OCR row when user edits */

ocrTableBody?.addEventListener(
  "input",
  (event) => {

    const input =
      event.target.closest(
        "input[data-field]"
      );

    if (!input) return;


    const index =
      Number(
        input.dataset.index
      );

    const field =
      input.dataset.field;


    if (
      ocrRows[index] &&
      field
    ) {

      ocrRows[index][field] =
        input.value;

    }

  }
);


/* Remove OCR row */

ocrTableBody?.addEventListener(
  "click",
  (event) => {

    const button =
      event.target.closest(
        "[data-remove-index]"
      );

    if (!button) return;


    const index =
      Number(
        button.dataset.removeIndex
      );


    if (
      !Number.isInteger(index)
    ) {
      return;
    }


    ocrRows.splice(
      index,
      1
    );


    renderOcrRows();

  }
);



/* =========================================================
   OCR -> MEDICINE FORM AUTO FILL
   ========================================================= */

function setSelectValue(field, value) {
  if (!field || !value) return;

  const wanted = String(value).trim().toLowerCase();

  const option = Array.from(field.options || []).find(
    opt =>
      String(opt.value).trim().toLowerCase() === wanted ||
      String(opt.textContent).trim().toLowerCase() === wanted ||
      String(opt.textContent).trim().toLowerCase().includes(wanted) ||
      wanted.includes(String(opt.textContent).trim().toLowerCase())
  );

  if (option) {
    field.value = option.value;
  }
}


function fillMedicineFormFromOcrRow(row) {

  if (!row) return;

  const medicineNameField =
    document.getElementById("medicineName");

  const batchField =
    document.getElementById("batchNumber");

  const quantityField =
    document.getElementById("quantity");

  const dosageFormField =
    document.getElementById("dosageForm");

  const strengthField =
    document.getElementById("strength");

  const unitField =
    document.getElementById("unit");

  const expiryField =
    document.getElementById("expiryDate");


  if (medicineNameField && row.name) {
    medicineNameField.value =
      String(row.name).trim();
  }


  if (batchField && row.batch) {
    batchField.value =
      String(row.batch).trim();
  }


  if (quantityField && row.quantity) {
    quantityField.value =
      String(row.quantity).trim();
  }


  if (dosageFormField && row.dosageForm) {
    setSelectValue(
      dosageFormField,
      row.dosageForm
    );
  }


  if (strengthField && row.strength) {
    setSelectValue(
      strengthField,
      row.strength
    );
  }


  if (unitField && row.unit) {
    unitField.value =
      String(row.unit).trim();
  }


  if (expiryField && row.expiry) {
    expiryField.value =
      String(row.expiry).trim();
  }


  /*
   * If OCR did not detect unit but detected dosage form,
   * use dosage form as the unit when appropriate.
   */
  if (
    unitField &&
    !unitField.value &&
    row.dosageForm
  ) {
    const dosage =
      String(row.dosageForm).trim();

    const unitOptions =
      Array.from(unitField.options || []);

    const matchingUnit =
      unitOptions.find(
        opt =>
          String(opt.value)
            .trim()
            .toLowerCase() ===
          dosage.toLowerCase()
      );

    if (matchingUnit) {
      unitField.value =
        matchingUnit.value;
    }
  }


  /*
   * Scroll to the main medicine form so the user can
   * immediately review the OCR result.
   */
  const form =
    document.getElementById("medicineForm");

  if (form) {
    form.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }


  if (typeof ocrProgress !== "undefined" &&
      ocrProgress) {

    ocrProgress.textContent =
      "✅ OCR መረጃው ወደ Add Medicine form ገብቷል። እባክዎ ያረጋግጡ።";
  }
}


/* =========================================================
   AUTO FILL FIRST OCR MEDICINE INTO MAIN FORM
   ========================================================= */

function autoFillMedicineFormFromOcr() {

  if (
    !Array.isArray(ocrRows) ||
    !ocrRows.length
  ) {
    return;
  }

  fillMedicineFormFromOcrRow(
    ocrRows[0]
  );
}



function parseCombinedExcelMedicineName(value) {
  const original = String(value ?? "").trim();

  if (!original) {
    return {
      medicineName: "",
      strength: "",
      dosageForm: ""
    };
  }

  // Common dosage-form abbreviations used in Excel medicine lists.
  const dosageAliases = {
    "inje": "Injection",
    "inj": "Injection",
    "inject": "Injection",
    "injection": "Injection",

    "tab": "Tablet",
    "tabs": "Tablet",
    "tablet": "Tablet",

    "cap": "Capsule",
    "caps": "Capsule",
    "capsule": "Capsule",

    "syr": "Syrup",
    "syrup": "Syrup",

    "susp": "Suspension",
    "suspension": "Suspension",

    "supp": "Suppository",
    "suppo": "Suppository",
    "suppository": "Suppository",

    "cream": "Cream",
    "oint": "Ointment",
    "ointment": "Ointment",

    "drops": "Drops",
    "drop": "Drops",

    "liq": "Liquid",
    "liquid": "Liquid",

    "solution": "Solution",
    "soln": "Solution"
  };

  const words = original.split(/\s+/);

  /*
   * Step 1:
   * Detect dosage form from the final word.
   *
   * Example:
   * diclofenac 75/3 ml inje
   *                         ^^^^
   */
  const lastWord = words[words.length - 1] || "";
  const lastKey = lastWord
    .toLowerCase()
    .replace(/[.,;:()[\]{}]/g, "");

  let dosageForm = dosageAliases[lastKey] || "";

  /*
   * Also support full dosage-form names stored in dosageData.
   */
  if (!dosageForm && typeof dosageData === "object" && dosageData) {
    const possibleForms = new Set();

    Object.values(dosageData).forEach(forms => {
      if (!forms || typeof forms !== "object") {
        return;
      }

      Object.keys(forms).forEach(form => {
        const cleanForm = String(form).trim();

        if (cleanForm) {
          possibleForms.add(cleanForm);
        }
      });
    });

    const lowerOriginal = original.toLowerCase();

    for (const form of possibleForms) {
      const lowerForm = form.toLowerCase();

      if (
        lowerOriginal.endsWith(" " + lowerForm) ||
        lowerOriginal === lowerForm
      ) {
        dosageForm = form;
        break;
      }
    }
  }

  /*
   * Step 2:
   * Remove dosage form from the end.
   *
   * Example:
   * diclofenac 75/3 ml inje
   * becomes:
   * diclofenac 75/3 ml
   */
  let beforeDosage = original;

  if (dosageForm) {
    beforeDosage = original
      .slice(0, original.length - lastWord.length)
      .trim();
  }

  /*
   * Step 3:
   * Detect strength.
   *
   * Supported examples:
   *   500 mg
   *   1 g
   *   75/3 ml
   *   75 / 3 ml
   *   0.4 mg/ml
   *   500 mg in 5 ml
   *   250 mg per 5 ml
   *
   * The important case is:
   *   diclofenac 75/3 ml inje
   */
  const strengthPatterns = [
    // Ratio with one unit at the end: 75/3 ml
    /(\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?\s*(?:mg|g|mcg|µg|ug|ml|l|%))\b/i,

    // Ratio with units on both sides: 0.4 mg/ml
    /(\d+(?:\.\d+)?\s*(?:mg|g|mcg|µg|ug|ml|l|%)\s*\/\s*\d+(?:\.\d+)?\s*(?:mg|g|mcg|µg|ug|ml|l|%))\b/i,

    // Number + unit, optionally "in/per" another volume:
    // 500 mg in 5 ml
    /(\d+(?:\.\d+)?\s*(?:mg|g|mcg|µg|ug|ml|l|%)(?:\s+(?:in|per)\s+\d+(?:\.\d+)?\s*(?:ml|l))?)\b/i
  ];

  let match = null;

  for (const pattern of strengthPatterns) {
    match = beforeDosage.match(pattern);

    if (match) {
      break;
    }
  }

  if (match) {
    const strength = match[1]
      .replace(/\s+/g, " ")
      .trim();

    const medicineName = beforeDosage
      .replace(match[0], "")
      .replace(/\s+/g, " ")
      .trim();

    return {
      medicineName,
      strength,
      dosageForm
    };
  }

  /*
   * If no strength was found, keep the remaining text
   * as the medicine name.
   */
  return {
    medicineName: beforeDosage,
    strength: "",
    dosageForm
  };
}


/* Read photo */

readPhotoBtn?.addEventListener(
  "click",
  async () => {

    const file =
      medicineImage?.files?.[0];


    if (!file) {

      alert(
        "እባክዎ መጀመሪያ የMedicine ፎቶ ይምረጡ ወይም ፎቶ ያንሱ።"
      );

      return;

    }


    if (
      typeof Tesseract ===
      "undefined"
    ) {

      alert(
        "OCR library አልተጫነም። Internet አብርተው ገጹን እንደገና ይክፈቱ።"
      );

      return;

    }


    readPhotoBtn.disabled =
      true;

    readPhotoBtn.textContent =
      "⏳ Reading...";


    if (ocrProgress) {

      ocrProgress.textContent =
        "⏳ ፎቶውን እያነበብን ነው...";

    }


    try {

      const result =
        await Tesseract.recognize(
          file,
          "eng",
          {
            logger:
              (message) => {

                if (
                  !ocrProgress
                ) {
                  return;
                }


                if (
                  message.status ===
                  "recognizing text"
                ) {

                  const percent =
                    Math.round(
                      (
                        message.progress ||
                        0
                      ) * 100
                    );

                  ocrProgress.textContent =
                    `⏳ OCR እያነበበ ነው... ${percent}%`;

                } else {

                  ocrProgress.textContent =
                    "⏳ " +
                    (
                      message.status ||
                      "Processing..."
                    );

                }

              }
          }
        );


      const text =
        cleanOcrText(
          result?.data?.text ||
          ""
        );


      if (ocrRawText) {
        ocrRawText.value =
          text;
      }


      if (!text) {

        alert(
          "ፎቶው ላይ የሚነበብ ጽሑፍ አልተገኘም። ግልጽ የሆነ ፎቶ ይጠቀሙ።"
        );

        return;

      }


      ocrRows =
        buildOcrRows(
          text
        );


      renderOcrRows();


      /*
       * Automatically put the first OCR medicine
       * into the main Add Medicine form.
       */
      autoFillMedicineFormFromOcr();


      if (ocrRows.length) {

        ocrProgress.textContent =
          `✅ ${ocrRows.length} የMedicine መስመሮች ተገኝተዋል። ከመቆጠብ በፊት እባክዎ ያረጋግጡ።`;

      } else {

        ocrProgress.textContent =
          "⚠️ OCR ጽሑፍ አግኝቷል፣ ግን Medicine rows መለየት አልቻለም።";

      }


    } catch (error) {

      console.error(
        "OCR error:",
        error
      );

      if (ocrProgress) {

        ocrProgress.textContent =
          "❌ OCR failed.";

      }


      alert(
        "PHOTO OCR ERROR\n\n" +
        (
          error?.message ||
          "Unknown error"
        )
      );

    } finally {

      readPhotoBtn.disabled =
        false;

      readPhotoBtn.textContent =
        "📖 Read Photo";

    }

  }
);


/* Save all OCR medicines */

saveOcrBtn?.addEventListener(
  "click",
  async () => {

    if (!ocrRows.length) {

      alert(
        "የሚቆጠብ Medicine የለም።"
      );

      return;

    }


    /*
     * Read the current input values one more time
     * before saving.
     */

    const inputs =
      ocrTableBody?.querySelectorAll(
        "input[data-field]"
      ) || [];


    inputs.forEach(
      input => {

        const index =
          Number(
            input.dataset.index
          );

        const field =
          input.dataset.field;


        if (
          ocrRows[index]
        ) {

          ocrRows[index][field] =
            input.value.trim();

        }

      }
    );


    const validRows =
      ocrRows.filter(
        row =>
          row.name &&
          row.quantity &&
          Number(row.quantity) > 0
      );


    if (!validRows.length) {

      alert(
        "Medicine Name እና Quantity ያላቸው መስመሮች የሉም።"
      );

      return;

    }


    const confirmed =
      confirm(
        `${validRows.length} Medicine record(s) ወደ Medicine List እንዲገቡ ያረጋግጡ።`
      );


    if (!confirmed) {
      return;
    }


    saveOcrBtn.disabled =
      true;

    saveOcrBtn.textContent =
      "⏳ Saving...";


    let saved = 0;
    let failed = 0;


    try {

      for (
        const row of validRows
      ) {

        try {

          await addDoc(
            collection(
              db,
              "medicines"
            ),
            {

              name:
                row.name,

              medicineName:
                row.name,

              batch:
                row.batch || "",

              batchNumber:
                row.batch || "",

              quantity:
                Number(
                  row.quantity
                ) || 0,

              dosageForm:
                row.dosageForm || "",

              strength:
                row.strength || "",

              unit:
                row.unit ||
                row.dosageForm ||
                "",

              expiry:
                row.expiry || "",

              expiryDate:
                row.expiry || "",

              source:
                "photo-ocr",

              createdAt:
                serverTimestamp()

            }
          );


          saved++;

        } catch (error) {

          console.error(
            "OCR medicine save failed:",
            error
          );

          failed++;

        }

      }


      if (failed === 0) {

        alert(
          `${saved} Medicine record(s) በትክክል ተቀምጠዋል።`
        );

      } else {

        alert(
          `Saved: ${saved}\nFailed: ${failed}`
        );

      }


      /*
       * Clear OCR area after successful save.
       */

      ocrRows = [];

      renderOcrRows();


      if (ocrRawText) {
        ocrRawText.value = "";
      }


      if (medicineImage) {
        medicineImage.value = "";
      }


      if (ocrPreview) {
        ocrPreview.style.display =
          "none";
      }


      if (ocrProgress) {

        ocrProgress.textContent =
          navigator.onLine
            ? "🟢 Saved. Firestore synchronization is active."
            : "🟠 Saved locally. It will sync when internet returns.";

      }


    } finally {

      saveOcrBtn.disabled =
        false;

      saveOcrBtn.textContent =
        "💾 Save All Medicines";

    }

  }
);


/* Clear OCR */

clearOcrBtn?.addEventListener(
  "click",
  () => {

    ocrRows = [];

    renderOcrRows();


    if (ocrRawText) {
      ocrRawText.value = "";
    }


    if (medicineImage) {
      medicineImage.value = "";
    }


    if (ocrPreview) {
      ocrPreview.style.display =
        "none";
    }


    if (ocrProgress) {
      ocrProgress.textContent =
        "";
    }

  }
);


/* Start medicine list */

initMedicineList();


console.log(
  "Medicine OCR system ready."
);

/* =========================================================
   EXCEL MEDICINE IMPORT
   Free SheetJS / XLSX
   ========================================================= */

    excelMedicineRows = [];
    for (let i = headerRowIndex + 1; i < rows.length; i++) {
      const data = rows[i];
      if (!data || data.length === 0) continue;

      const combinedMedicineName = String(data[medicineNameIndex] ?? "").trim();
      if (!combinedMedicineName) continue;

      let medicineName = combinedMedicineName;
      let parsedStrength = "";
      let parsedDosageForm = "";

      try {
        if (typeof parseCombinedExcelMedicineName === "function") {
          const parsedMedicine = parseCombinedExcelMedicineName(combinedMedicineName);
          medicineName = parsedMedicine.medicineName || combinedMedicineName;
          parsedStrength = parsedMedicine.strength || "";
          parsedDosageForm = parsedMedicine.dosageForm || "";
        }
      } catch (e) {
        medicineName = combinedMedicineName;
      }

      const batchNumber = String(data[batchIndex] ?? "").trim();
      const rawQty = data[quantityIndex];
      const quantity = parseInt(rawQty) || 0;

      const dosageForm = (dosageFormIndex !== -1 && data[dosageFormIndex]) 
        ? String(data[dosageFormIndex]).trim() 
        : parsedDosageForm;

      const strength = (strengthIndex !== -1 && data[strengthIndex]) 
        ? String(data[strengthIndex]).trim() 
        : parsedStrength;

      const unit = (unitIndex !== -1 && data[unitIndex]) 
        ? String(data[unitIndex]).trim() 
        : "";

      const expiryDate = (expiryIndex !== -1 && data[expiryIndex]) 
        ? String(data[expiryIndex]).trim() 
        : "";

      let unitPrice = 0;
      if (unitPriceIndex !== -1 && data[unitPriceIndex] !== undefined) {
        unitPrice = parseFloat(String(data[unitPriceIndex]).replace(/[^0-9.]/g, '')) || 0;
      }

      let totalPrice = 0;
      if (totalPriceIndex !== -1 && data[totalPriceIndex] !== undefined) {
        totalPrice = parseFloat(String(data[totalPriceIndex]).replace(/[^0-9.]/g, '')) || 0;
      }

      if (totalPrice === 0 && unitPrice > 0 && quantity > 0) {
        totalPrice = unitPrice * quantity;
      }

      const remark = (remarkIndex !== -1 && data[remarkIndex]) 
        ? String(data[remarkIndex]).trim() 
        : "";

      excelMedicineRows.push({
        medicineName,
        batchNumber,
        quantity,
        dosageForm,
        strength,
        unit,
        expiryDate,
        unitPrice,
        totalPrice,
        unit_price: unitPrice,
        total_price: totalPrice,
        price: unitPrice,
        remark
      });
    }

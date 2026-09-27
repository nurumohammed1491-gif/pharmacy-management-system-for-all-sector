console.log("BIN-CARD.JS STARTED");

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


const binCollection =
  collection(db, "binCard");


const table =
  document.getElementById(
    "binTableBody"
  );


const medicineFilter =
  document.getElementById(
    "binMedicineFilter"
  );


const departmentFilter =
  document.getElementById(
    "binDepartmentFilter"
  );


const search =
  document.getElementById(
    "binSearch"
  );


let binList = [];


function escapeHtml(value) {

  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

}


/* =========================
   LOAD BIN CARD
========================= */

onSnapshot(
  binCollection,

  (snapshot) => {

    binList = [];

    snapshot.forEach((snap) => {

      binList.push({
        id: snap.id,
        ...snap.data()
      });

    });


    binList.sort((a, b) => {

      const ad =
        String(
          a.date ||
          a.issueDate ||
          ""
        );

      const bd =
        String(
          b.date ||
          b.issueDate ||
          ""
        );

      return bd.localeCompare(ad);

    });


    loadMedicineFilter();

    displayBinCard();

  },

  (error) => {

    console.error(
      "Bin card loading error:",
      error
    );


    if (table) {

      table.innerHTML = `

        <tr>

          <td
            colspan="9"
            style="
              color:red;
              text-align:center;
              padding:20px;
            "
          >

            ❌ Bin Card could not be loaded.

            <br>

            ${escapeHtml(error.message)}

          </td>

        </tr>

      `;

    }

  }

);


/* =========================
   MEDICINE FILTER
========================= */

function loadMedicineFilter() {

  if (!medicineFilter) return;


  const current =
    medicineFilter.value;


  const names =
    new Set();


  binList.forEach((item) => {

    const name =
      item.medicineName ||
      item.name ||
      "";


    if (name) {
      names.add(name);
    }

  });


  medicineFilter.innerHTML =
    '<option value="">All Medicines</option>';


  [...names]
    .sort((a,b) =>
      String(a).localeCompare(
        String(b)
      )
    )
    .forEach((name) => {

      const option =
        document.createElement(
          "option"
        );

      option.value = name;
      option.textContent = name;

      medicineFilter.appendChild(
        option
      );

    });


  if (
    [...names].includes(current)
  ) {

    medicineFilter.value =
      current;

  }

}


/* =========================
   DISPLAY
========================= */

function getBinCardMedicineDisplayName(item) {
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


function displayBinCard() {

  if (!table) return;


  const selectedMedicine =
    medicineFilter?.value || "";


  const selectedDepartment =
    departmentFilter?.value || "";


  const searchValue =
    search?.value
      ?.trim()
      .toLowerCase() || "";


  const filtered =
    binList.filter((item) => {

      const name =
        getBinCardMedicineDisplayName(item);


      const department =
        item.issuedTo ||
        item.department ||
        item.ward ||
        "";


      const searchText = [

        name,
        item.batchNumber,
        item.batch,
        department,
        item.remark,
        item.referenceId,
        item.id

      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();


      if (
        selectedMedicine &&
        name !== selectedMedicine
      ) {
        return false;
      }


      if (
        selectedDepartment &&
        department !== selectedDepartment
      ) {
        return false;
      }


      return searchText.includes(
        searchValue
      );

    });


  table.innerHTML = "";


  if (!filtered.length) {

    table.innerHTML = `

      <tr>

        <td
          colspan="9"
          style="
            text-align:center;
            padding:25px;
          "
        >

          📋 No Bin Card records found.

        </td>

      </tr>

    `;

    return;

  }


  filtered.forEach((item) => {

    const row =
      document.createElement("tr");


    row.innerHTML = `

      <td>
        ${escapeHtml(
          item.date ||
          item.issueDate ||
          item.transactionDate ||
          "-"
        )}
      </td>

      <td>
        ${escapeHtml(
          item.referenceId ||
          item.id ||
          "-"
        )}
      </td>

      <td>
        <strong>
          ${escapeHtml(
            getBinCardMedicineDisplayName(item)
          )}
        </strong>
      </td>

      <td>
        ${escapeHtml(
          item.batchNumber ||
          item.batch ||
          "-"
        )}
      </td>

      <td>
        ${Number(
          item.received ??
          item.receivedQuantity ??
          0
        ).toLocaleString()}
      </td>

      <td>
        ${Number(
          item.issued ??
          item.issuedQuantity ??
          0
        ).toLocaleString()}
      </td>

      <td>
        <strong>
          ${Number(
            item.balance ||
            item.quantity ||
            0
          ).toLocaleString()}
        </strong>
      </td>

      <td>
        ${escapeHtml(
          item.issuedTo ||
          item.department ||
          item.ward ||
          "-"
        )}
      </td>

      <td>
        ${escapeHtml(
          item.remark || "-"
        )}
      </td>

    `;


    table.appendChild(row);

  });

}


medicineFilter?.addEventListener(
  "change",
  displayBinCard
);


departmentFilter?.addEventListener(
  "change",
  displayBinCard
);


search?.addEventListener(
  "input",
  displayBinCard
);


/* =========================
   EXCEL
========================= */

document
  .getElementById(
    "exportBinExcelBtn"
  )
  ?.addEventListener(
    "click",
    () => {

      if (
        typeof XLSX === "undefined"
      ) {

        alert(
          "Excel library አልተጫነም።"
        );

        return;

      }


      const rows =
        binList.map((item) => ({

          "Date":
            item.date ||
            item.issueDate ||
            "",

          "Reference":
            item.referenceId ||
            item.id ||
            "",

          "Medicine Name":
            item.medicineName ||
            item.name ||
            "",

          "Batch No.":
            item.batchNumber ||
            item.batch ||
            "",

          "Received":
            Number(
              item.received || 0
            ),

          "Issued":
            Number(
              item.issued || 0
            ),

          "Balance":
            Number(
              item.balance ||
              item.quantity ||
              0
            ),

          "Department / Ward":
            item.issuedTo ||
            item.department ||
            item.ward ||
            "",

          "Remark":
            item.remark || ""

        }));


      const worksheet =
        XLSX.utils.json_to_sheet(
          rows
        );


      const workbook =
        XLSX.utils.book_new();


      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Bin Card"
      );


      worksheet["!cols"] = [

        { wch: 14 },
        { wch: 18 },
        { wch: 25 },
        { wch: 15 },
        { wch: 12 },
        { wch: 12 },
        { wch: 12 },
        { wch: 25 },
        { wch: 30 }

      ];


      const date =
        new Date()
          .toISOString()
          .slice(0,10);


      XLSX.writeFile(
        workbook,
        `medicine-bin-card-${date}.xlsx`
      );

    }
  );


/* =========================
   PRINT / PDF
========================= */

document
  .getElementById(
    "printBinBtn"
  )
  ?.addEventListener(
    "click",
    () => {

      window.print();

    }
  );


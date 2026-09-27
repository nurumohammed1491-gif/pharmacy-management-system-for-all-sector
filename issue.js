console.log("ISSUE.JS STARTED - ORDER / PICK LIST / ISSUE HISTORY");

import { db } from "./firebase.js";

import {
  collection,
  onSnapshot,
  doc,
  addDoc,
  updateDoc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


/* =========================================================
   COLLECTIONS
========================================================= */

const inventoryCollection = collection(db, "inventory");
const orderCollection = collection(db, "orders");
const issueCollection = collection(db, "stockIssues");


/* =========================================================
   ELEMENTS
========================================================= */

const issueMessage = document.getElementById("issueMessage");

/* Tabs */
const tabButtons = document.querySelectorAll(".tab-btn");
const tabSections = document.querySelectorAll(".section");

/* Order */
const orderForm = document.getElementById("orderForm");
const orderInventoryId = document.getElementById("orderInventoryId");
const orderAvailableStock = document.getElementById("orderAvailableStock");
const orderQuantity = document.getElementById("orderQuantity");
const orderDepartment = document.getElementById("orderDepartment");
const orderOtherDepartmentBox =
  document.getElementById("orderOtherDepartmentBox");
const orderOtherDepartment =
  document.getElementById("orderOtherDepartment");
const orderDate = document.getElementById("orderDate");
const orderRemark = document.getElementById("orderRemark");
const orderTableBody = document.getElementById("orderTableBody");
const orderSearch = document.getElementById("orderSearch");

/* Pick List */
const pickTableBody = document.getElementById("pickTableBody");
const pickSearch = document.getElementById("pickSearch");
const pendingOrderCount = document.getElementById("pendingOrderCount");
const pickedOrderCount = document.getElementById("pickedOrderCount");
const totalOrderedQty = document.getElementById("totalOrderedQty");

/* Issue */
const issueForm = document.getElementById("issueForm");
const issueInventoryId = document.getElementById("issueInventoryId");
const issueQuantity = document.getElementById("issueQuantity");
const issueDepartment = document.getElementById("issueDepartment");
const otherDepartmentBox = document.getElementById("otherDepartmentBox");
const otherDepartment = document.getElementById("otherDepartment");
const issueDate = document.getElementById("issueDate");
const issueRemark = document.getElementById("issueRemark");
const availableStock = document.getElementById("availableStock");
const selectedOrderInfo = document.getElementById("selectedOrderInfo");

/* Issue History */
const issueTableBody = document.getElementById("issueTableBody");
const issueSearch = document.getElementById("issueSearch");
const totalIssues = document.getElementById("totalIssues");
const totalIssuedQty = document.getElementById("totalIssuedQty");


/* =========================================================
   DATA
========================================================= */

let inventoryList = [];
let orderList = [];
let issueList = [];

let selectedOrderIdForIssue = null;


/* =========================================================
   HELPERS
========================================================= */

function escapeHtml(value) {

  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

}


function todayString() {

  const now = new Date();

  const y = now.getFullYear();

  const m = String(now.getMonth() + 1)
    .padStart(2, "0");

  const d = String(now.getDate())
    .padStart(2, "0");

  return `${y}-${m}-${d}`;

}


function medicineName(item) {

  return item?.medicineName ||
         item?.name ||
         "-";

}


function batchNumber(item) {

  return item?.batchNumber ||
         item?.batch ||
         "-";

}


function itemUnit(item) {

  return item?.unit || "-";

}


function itemQuantity(item) {

  return Number(item?.quantity) || 0;

}


function showMessage(message, type = "success") {

  if (!issueMessage) return;

  issueMessage.textContent = message;

  issueMessage.style.display = "block";

  if (type === "error") {

    issueMessage.style.background = "#ffebee";
    issueMessage.style.color = "#b71c1c";

  } else {

    issueMessage.style.background = "#e8f5e9";
    issueMessage.style.color = "#1b5e20";

  }

  setTimeout(() => {

    if (issueMessage) {
      issueMessage.style.display = "none";
    }

  }, 5000);

}


function statusHtml(status) {

  const value = String(status || "Pending");

  if (value === "Picked") {

    return `<span class="status status-picked">Picked</span>`;

  }

  if (value === "Issued") {

    return `<span class="status status-issued">Issued</span>`;

  }

  return `<span class="status status-pending">Pending</span>`;

}


function departmentValue(selectElement, otherElement) {

  let department =
    selectElement?.value?.trim() || "";

  if (department === "Other") {

    department =
      otherElement?.value?.trim() || "";

  }

  return department;

}


/* =========================================================
   DEFAULT DATES
========================================================= */

if (orderDate) {
  orderDate.value = todayString();
}

if (issueDate) {
  issueDate.value = todayString();
}


/* =========================================================
   TABS
========================================================= */

tabButtons.forEach((button) => {

  button.addEventListener("click", () => {

    const targetId = button.dataset.tab;

    tabButtons.forEach((btn) => {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    tabSections.forEach((section) => {

      section.classList.toggle(
        "hidden",
        section.id !== targetId
      );

    });

  });

});


function openTab(id) {

  const button =
    document.querySelector(
      `.tab-btn[data-tab="${id}"]`
    );

  if (button) {
    button.click();
  }

}


/* =========================================================
   LOAD INVENTORY
========================================================= */

onSnapshot(
  inventoryCollection,
  (snapshot) => {

    inventoryList = [];

    snapshot.forEach((snap) => {

      inventoryList.push({
        id: snap.id,
        ...snap.data()
      });

    });

    inventoryList.sort((a, b) =>
      medicineName(a).localeCompare(medicineName(b))
    );

    loadInventoryOptions();
    updateOrderAvailableStock();
    updateAvailableStock();

  },
  (error) => {

    console.error(
      "Inventory listener error:",
      error
    );

    showMessage(
      "Inventory ማንበብ አልተቻለም።\n" +
      error.message,
      "error"
    );

  }
);


/* =========================================================
   INVENTORY OPTIONS
========================================================= */

function loadInventoryOptions() {

  if (orderInventoryId) {

    const currentValue =
      orderInventoryId.value;

    orderInventoryId.innerHTML =
      '<option value="">Medicine / Batch ይምረጡ...</option>';

    inventoryList.forEach((item) => {

      const option =
        document.createElement("option");

      option.value = item.id;

      option.textContent =
        `${medicineName(item)} | Batch: ${batchNumber(item)} | Stock: ${itemQuantity(item)} ${itemUnit(item)}`;

      orderInventoryId.appendChild(option);

    });

    if (
      inventoryList.some(
        item => item.id === currentValue
      )
    ) {
      orderInventoryId.value = currentValue;
    }

  }


  if (issueInventoryId) {

    const currentValue =
      issueInventoryId.value;

    issueInventoryId.innerHTML =
      '<option value="">Medicine / Batch ይምረጡ...</option>';

    inventoryList.forEach((item) => {

      const option =
        document.createElement("option");

      option.value = item.id;

      option.textContent =
        `${medicineName(item)} | Batch: ${batchNumber(item)} | Stock: ${itemQuantity(item)} ${itemUnit(item)}`;

      issueInventoryId.appendChild(option);

    });

    if (
      inventoryList.some(
        item => item.id === currentValue
      )
    ) {
      issueInventoryId.value = currentValue;
    }

  }

}


/* =========================================================
   ORDER AVAILABLE STOCK
========================================================= */

function updateOrderAvailableStock() {

  if (!orderAvailableStock) return;

  const item =
    inventoryList.find(
      x => x.id === orderInventoryId?.value
    );

  if (!item) {

    orderAvailableStock.textContent =
      "Available Stock: -";

    return;
  }

  orderAvailableStock.textContent =
    `Available Stock: ${itemQuantity(item)} ${itemUnit(item)}`;

}


orderInventoryId?.addEventListener(
  "change",
  updateOrderAvailableStock
);


/* =========================================================
   ISSUE AVAILABLE STOCK
========================================================= */

function updateAvailableStock() {

  if (!availableStock) return;

  const item =
    inventoryList.find(
      x => x.id === issueInventoryId?.value
    );

  if (!item) {

    availableStock.textContent =
      "Available Stock: -";

    return;
  }

  availableStock.textContent =
    `Available Stock: ${itemQuantity(item)} ${itemUnit(item)}`;

}


issueInventoryId?.addEventListener(
  "change",
  updateAvailableStock
);


/* =========================================================
   ORDER DEPARTMENT
========================================================= */

orderDepartment?.addEventListener(
  "change",
  () => {

    if (!orderOtherDepartmentBox) return;

    if (
      orderDepartment.value === "Other"
    ) {

      orderOtherDepartmentBox.style.display =
        "block";

      orderOtherDepartment?.setAttribute(
        "required",
        "required"
      );

    } else {

      orderOtherDepartmentBox.style.display =
        "none";

      orderOtherDepartment?.removeAttribute(
        "required"
      );

      if (orderOtherDepartment) {
        orderOtherDepartment.value = "";
      }

    }

  }
);


/* =========================================================
   ISSUE DEPARTMENT
========================================================= */

issueDepartment?.addEventListener(
  "change",
  () => {

    if (!otherDepartmentBox) return;

    if (
      issueDepartment.value === "Other"
    ) {

      otherDepartmentBox.style.display =
        "block";

      otherDepartment?.setAttribute(
        "required",
        "required"
      );

    } else {

      otherDepartmentBox.style.display =
        "none";

      otherDepartment?.removeAttribute(
        "required"
      );

      if (otherDepartment) {
        otherDepartment.value = "";
      }

    }

  }
);


/* =========================================================
   LOAD ORDERS
========================================================= */

onSnapshot(
  orderCollection,
  (snapshot) => {

    orderList = [];

    snapshot.forEach((snap) => {

      orderList.push({
        id: snap.id,
        ...snap.data()
      });

    });

    orderList.sort((a, b) => {

      const ad =
        String(a.orderDate || "");

      const bd =
        String(b.orderDate || "");

      return bd.localeCompare(ad);

    });

    displayOrders();
    displayPickList();
    updateOrderSummary();

  },
  (error) => {

    console.error(
      "Order listener error:",
      error
    );

    if (orderTableBody) {

      orderTableBody.innerHTML = `
        <tr>
          <td colspan="8"
              style="text-align:center;color:red;padding:20px;">
            ❌ Orders could not be loaded.
            <br>
            ${escapeHtml(error.message)}
          </td>
        </tr>
      `;

    }

    if (pickTableBody) {

      pickTableBody.innerHTML = `
        <tr>
          <td colspan="9"
              style="text-align:center;color:red;padding:20px;">
            ❌ Pick List could not be loaded.
            <br>
            ${escapeHtml(error.message)}
          </td>
        </tr>
      `;

    }

  }
);


/* =========================================================
   ORDER SUMMARY
========================================================= */

function updateOrderSummary() {

  const pending =
    orderList.filter(
      item => (item.status || "Pending") === "Pending"
    ).length;

  const picked =
    orderList.filter(
      item => item.status === "Picked"
    ).length;

  const qty =
    orderList.reduce(
      (sum, item) =>
        sum + Number(item.quantity || 0),
      0
    );

  if (pendingOrderCount) {
    pendingOrderCount.textContent =
      pending.toLocaleString();
  }

  if (pickedOrderCount) {
    pickedOrderCount.textContent =
      picked.toLocaleString();
  }

  if (totalOrderedQty) {
    totalOrderedQty.textContent =
      qty.toLocaleString();
  }

}


/* =========================================================
   DISPLAY ORDERS
========================================================= */

function displayOrders() {

  if (!orderTableBody) return;

  const searchValue =
    orderSearch?.value?.trim().toLowerCase() || "";

  const filtered =
    orderList.filter((item) => {

      const text = [

        item.medicineName,
        item.name,
        item.batchNumber,
        item.batch,
        item.department,
        item.remark,
        item.referenceId,
        item.status

      ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

      return text.includes(searchValue);

    });


  orderTableBody.innerHTML = "";


  if (!filtered.length) {

    orderTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="empty">
          📝 No orders found.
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
          item.orderDate || "-"
        )}
      </td>

      <td>
        <strong>
          ${escapeHtml(
            item.medicineName ||
            item.name ||
            "-"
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
          item.quantity || 0
        ).toLocaleString()}
      </td>

      <td>
        ${escapeHtml(
          item.unit || "-"
        )}
      </td>

      <td>
        ${escapeHtml(
          item.department || "-"
        )}
      </td>

      <td>
        ${statusHtml(item.status)}
      </td>

      <td>
        ${escapeHtml(
          item.referenceId ||
          item.id ||
          "-"
        )}
      </td>

    `;

    orderTableBody.appendChild(row);

  });

}


orderSearch?.addEventListener(
  "input",
  displayOrders
);


/* =========================================================
   SAVE ORDER
========================================================= */

orderForm?.addEventListener(
  "submit",
  async (event) => {

    event.preventDefault();

    const inventoryId =
      orderInventoryId?.value || "";

    const selectedItem =
      inventoryList.find(
        item => item.id === inventoryId
      );

    const qty =
      Number(orderQuantity?.value);


    if (!selectedItem) {

      showMessage(
        "እባክዎ Medicine / Batch ይምረጡ።",
        "error"
      );

      return;
    }


    if (!Number.isFinite(qty) || qty <= 0) {

      showMessage(
        "እባክዎ ትክክለኛ Order Quantity ያስገቡ።",
        "error"
      );

      return;
    }


    const currentStock =
      itemQuantity(selectedItem);


    if (qty > currentStock) {

      showMessage(
        `በቂ stock የለም። Available: ${currentStock}`,
        "error"
      );

      return;
    }


    const department =
      departmentValue(
        orderDepartment,
        orderOtherDepartment
      );


    if (!department) {

      showMessage(
        "እባክዎ Department / Ward ይምረጡ።",
        "error"
      );

      return;
    }


    const date =
      orderDate?.value ||
      todayString();


    const remark =
      orderRemark?.value?.trim() || "";


    const referenceId =
      "ORD-" +
      Date.now()
        .toString(36)
        .toUpperCase();


    try {

      await addDoc(
        orderCollection,
        {

          referenceId,

          inventoryId,

          medicineName:
            medicineName(selectedItem),

          name:
            medicineName(selectedItem),

          batchNumber:
            batchNumber(selectedItem),

          batch:
            batchNumber(selectedItem),

          quantity: qty,

          unit:
            itemUnit(selectedItem),

          requestedStock:
            currentStock,

          department,

          orderDate: date,

          date,

          remark,

          status: "Pending",

          createdAt:
            new Date().toISOString()

        }
      );


      showMessage(
        `✅ Order ተመዝግቧል።\n${medicineName(selectedItem)} - ${qty} ${itemUnit(selectedItem)}\nReference: ${referenceId}`,
        "success"
      );


      orderForm.reset();

      if (orderDate) {
        orderDate.value =
          todayString();
      }

      if (orderOtherDepartmentBox) {
        orderOtherDepartmentBox.style.display =
          "none";
      }

      updateOrderAvailableStock();

    } catch (error) {

      console.error(
        "Order save error:",
        error
      );

      showMessage(
        "❌ Order ማስቀመጥ አልተቻለም።\n" +
        error.message,
        "error"
      );

    }

  }
);


/* =========================================================
   CLEAR ORDER
========================================================= */

document
  .getElementById("clearOrderBtn")
  ?.addEventListener(
    "click",
    () => {

      orderForm?.reset();

      if (orderDate) {
        orderDate.value =
          todayString();
      }

      if (orderOtherDepartmentBox) {
        orderOtherDepartmentBox.style.display =
          "none";
      }

      updateOrderAvailableStock();

    }
  );


/* =========================================================
   PICK LIST
========================================================= */

function displayPickList() {

  if (!pickTableBody) return;

  const searchValue =
    pickSearch?.value?.trim().toLowerCase() || "";


  const filtered =
    orderList.filter((item) => {

      const status =
        item.status || "Pending";

      if (
        status !== "Pending" &&
        status !== "Picked"
      ) {
        return false;
      }


      const text = [

        item.medicineName,
        item.name,
        item.batchNumber,
        item.batch,
        item.department,
        item.remark,
        item.referenceId,
        status

      ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();


      return text.includes(searchValue);

    });


  pickTableBody.innerHTML = "";


  if (!filtered.length) {

    pickTableBody.innerHTML = `
      <tr>
        <td colspan="9" class="empty">
          📋 No pending/picked orders.
        </td>
      </tr>
    `;

    return;

  }


  filtered.forEach((item) => {

    const row =
      document.createElement("tr");


    const status =
      item.status || "Pending";


    let action = "";


    if (status === "Pending") {

      action = `
        <button
          class="success pick-btn"
          data-id="${escapeHtml(item.id)}"
        >
          📦 Pick
        </button>
      `;

    } else if (status === "Picked") {

      action = `
        <button
          class="danger issue-order-btn"
          data-id="${escapeHtml(item.id)}"
        >
          ➖ Issue
        </button>
      `;

    }


    row.innerHTML = `

      <td>
        ${escapeHtml(
          item.orderDate || "-"
        )}
      </td>

      <td>
        <strong>
          ${escapeHtml(
            item.medicineName ||
            item.name ||
            "-"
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
          item.quantity || 0
        ).toLocaleString()}
      </td>

      <td>
        ${escapeHtml(
          item.unit || "-"
        )}
      </td>

      <td>
        ${escapeHtml(
          item.department || "-"
        )}
      </td>

      <td>
        ${statusHtml(status)}
      </td>

      <td>
        ${escapeHtml(
          item.referenceId ||
          item.id ||
          "-"
        )}
      </td>

      <td>
        ${action}
      </td>

    `;


    pickTableBody.appendChild(row);

  });


  document
    .querySelectorAll(".pick-btn")
    .forEach((button) => {

      button.addEventListener(
        "click",
        () => pickOrder(button.dataset.id)
      );

    });


  document
    .querySelectorAll(".issue-order-btn")
    .forEach((button) => {

      button.addEventListener(
        "click",
        () => issuePickedOrder(button.dataset.id)
      );

    });

}


pickSearch?.addEventListener(
  "input",
  displayPickList
);


/* =========================================================
   PICK ORDER
========================================================= */

async function pickOrder(orderId) {

  const order =
    orderList.find(
      item => item.id === orderId
    );


  if (!order) {

    showMessage(
      "Order አልተገኘም።",
      "error"
    );

    return;
  }


  try {

    await updateDoc(
      doc(
        db,
        "orders",
        orderId
      ),
      {

        status: "Picked",

        pickedAt:
          new Date().toISOString()

      }
    );


    showMessage(
      `✅ Pick List ተዘጋጅቷል።\n${order.medicineName} - ${order.quantity} ${order.unit}`,
      "success"
    );


  } catch (error) {

    console.error(
      "Pick order error:",
      error
    );

    showMessage(
      "❌ Pick ማድረግ አልተቻለም።\n" +
      error.message,
      "error"
    );

  }

}


/* =========================================================
   SEND PICKED ORDER TO ISSUE
========================================================= */

function issuePickedOrder(orderId) {

  const order =
    orderList.find(
      item => item.id === orderId
    );


  if (!order) {

    showMessage(
      "Order አልተገኘም።",
      "error"
    );

    return;
  }


  const inventoryItem =
    inventoryList.find(
      item =>
        item.id === order.inventoryId
    );


  if (!inventoryItem) {

    showMessage(
      "የOrder የInventory መረጃ አልተገኘም።",
      "error"
    );

    return;
  }


  selectedOrderIdForIssue =
    order.id;


  if (issueInventoryId) {
    issueInventoryId.value =
      inventoryItem.id;
  }


  if (issueQuantity) {
    issueQuantity.value =
      order.quantity;
  }


  if (issueDepartment) {

    const options =
      Array.from(
        issueDepartment.options
      );

    const exists =
      options.some(
        option =>
          option.value ===
          order.department
      );


    if (exists) {

      issueDepartment.value =
        order.department;

      issueDepartment.dispatchEvent(
        new Event("change")
      );

    } else {

      issueDepartment.value =
        "Other";

      issueDepartment.dispatchEvent(
        new Event("change")
      );

      if (otherDepartment) {
        otherDepartment.value =
          order.department || "";
      }

    }

  }


  if (issueDate) {
    issueDate.value =
      todayString();
  }


  if (issueRemark) {

    issueRemark.value =
      order.remark ||
      `Order ${order.referenceId || order.id}`;

  }


  if (selectedOrderInfo) {

    selectedOrderInfo.style.display =
      "block";

    selectedOrderInfo.innerHTML = `
      <strong>📋 Selected Pick List</strong><br>
      Reference:
      ${escapeHtml(
        order.referenceId ||
        order.id
      )}
      <br>
      Medicine:
      ${escapeHtml(
        order.medicineName ||
        "-"
      )}
      <br>
      Quantity:
      ${Number(
        order.quantity || 0
      ).toLocaleString()}
      ${escapeHtml(
        order.unit || ""
      )}
      <br>
      Department:
      ${escapeHtml(
        order.department || "-"
      )}
    `;

  }


  updateAvailableStock();

  openTab("issueSection");

}


/* =========================================================
   ISSUE HISTORY
========================================================= */

onSnapshot(
  issueCollection,
  (snapshot) => {

    issueList = [];

    snapshot.forEach((snap) => {

      issueList.push({
        id: snap.id,
        ...snap.data()
      });

    });


    issueList.sort((a, b) => {

      const ad =
        String(
          a.issueDate ||
          a.date ||
          ""
        );

      const bd =
        String(
          b.issueDate ||
          b.date ||
          ""
        );

      return bd.localeCompare(ad);

    });


    displayIssues();
    updateIssueSummary();

  },
  (error) => {

    console.error(
      "Issue listener error:",
      error
    );

    if (issueTableBody) {

      issueTableBody.innerHTML = `
        <tr>
          <td colspan="9"
              style="text-align:center;color:red;padding:20px;">
            ❌ Issue history could not be loaded.
            <br>
            ${escapeHtml(error.message)}
          </td>
        </tr>
      `;

    }

  }
);


/* =========================================================
   DISPLAY ISSUE HISTORY
========================================================= */

function displayIssues() {

  if (!issueTableBody) return;


  const searchValue =
    issueSearch?.value?.trim().toLowerCase() || "";


  const filtered =
    issueList.filter((item) => {

      const text = [

        item.medicineName,
        item.name,
        item.batchNumber,
        item.batch,
        item.issuedTo,
        item.department,
        item.ward,
        item.remark,
        item.referenceId

      ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();


      return text.includes(searchValue);

    });


  issueTableBody.innerHTML = "";


  if (!filtered.length) {

    issueTableBody.innerHTML = `
      <tr>
        <td colspan="9" class="empty">
          📦 No issue records found.
        </td>
      </tr>
    `;

    return;

  }


  filtered.forEach((item) => {

    const row =
      document.createElement("tr");


    const issuedTo =
      item.issuedTo ||
      item.department ||
      item.ward ||
      "-";


    row.innerHTML = `

      <td>
        ${escapeHtml(
          item.issueDate ||
          item.date ||
          "-"
        )}
      </td>

      <td>
        <strong>
          ${escapeHtml(
            item.medicineName ||
            item.name ||
            "-"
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
          item.issuedQuantity ||
          item.quantityIssued ||
          0
        ).toLocaleString()}
      </td>

      <td>
        ${escapeHtml(
          item.unit || "-"
        )}
      </td>

      <td>
        ${escapeHtml(
          issuedTo
        )}
      </td>

      <td>
        ${Number(
          item.balance ||
          item.remainingStock ||
          0
        ).toLocaleString()}
      </td>

      <td>
        ${escapeHtml(
          item.remark || "-"
        )}
      </td>

      <td>
        ${escapeHtml(
          item.referenceId ||
          item.id ||
          "-"
        )}
      </td>

    `;


    issueTableBody.appendChild(row);

  });

}


issueSearch?.addEventListener(
  "input",
  displayIssues
);


/* =========================================================
   ISSUE SUMMARY
========================================================= */

function updateIssueSummary() {

  if (totalIssues) {

    totalIssues.textContent =
      issueList.length.toLocaleString();

  }


  const qty =
    issueList.reduce(
      (sum, item) =>

        sum +
        Number(
          item.issuedQuantity ||
          item.quantityIssued ||
          0
        ),

      0
    );


  if (totalIssuedQty) {

    totalIssuedQty.textContent =
      qty.toLocaleString();

  }

}


/* =========================================================
   SAVE ISSUE
========================================================= */

issueForm?.addEventListener(
  "submit",
  async (event) => {

    event.preventDefault();


    const inventoryId =
      issueInventoryId?.value || "";


    const selectedItem =
      inventoryList.find(
        item => item.id === inventoryId
      );


    const qty =
      Number(issueQuantity?.value);


    if (!selectedItem) {

      showMessage(
        "እባክዎ Medicine / Batch ይምረጡ።",
        "error"
      );

      return;
    }


    if (
      !Number.isFinite(qty) ||
      qty <= 0
    ) {

      showMessage(
        "እባክዎ ትክክለኛ Issue Quantity ያስገቡ።",
        "error"
      );

      return;
    }


    const currentStock =
      itemQuantity(selectedItem);


    if (qty > currentStock) {

      showMessage(
        `በቂ stock የለም። Available: ${currentStock}`,
        "error"
      );

      return;
    }


    const department =
      departmentValue(
        issueDepartment,
        otherDepartment
      );


    if (!department) {

      showMessage(
        "እባክዎ Department / Ward ይምረጡ።",
        "error"
      );

      return;
    }


    const date =
      issueDate?.value ||
      todayString();


    const remark =
      issueRemark?.value?.trim() || "";


    const remainingStock =
      currentStock - qty;


    const referenceId =
      "ISS-" +
      Date.now()
        .toString(36)
        .toUpperCase();


    const inventoryRef =
      doc(
        db,
        "inventory",
        selectedItem.id
      );


    const issueRef =
      doc(
        db,
        "stockIssues",
        referenceId
      );


    const binRef =
      doc(
        db,
        "binCard",
        referenceId
      );


    const batch =
      writeBatch(db);


    /* =========================
       UPDATE INVENTORY
    ========================= */

    batch.update(
      inventoryRef,
      {

        quantity:
          remainingStock,

        totalPrice:
          remainingStock *
          (
            Number(
              selectedItem.unitPrice
            ) || 0
          ),

        updatedAt:
          new Date().toISOString()

      }
    );


    /* =========================
       ISSUE RECORD
    ========================= */

    batch.set(
      issueRef,
      {

        referenceId,

        inventoryId:
          selectedItem.id,

        medicineName:
          medicineName(selectedItem),

        name:
          medicineName(selectedItem),

        batchNumber:
          batchNumber(selectedItem),

        batch:
          batchNumber(selectedItem),

        issuedQuantity:
          qty,

        quantityIssued:
          qty,

        unit:
          itemUnit(selectedItem),

        previousStock:
          currentStock,

        balance:
          remainingStock,

        remainingStock,

        issuedTo:
          department,

        department,

        issueDate:
          date,

        date,

        remark,

        orderId:
          selectedOrderIdForIssue || "",

        createdAt:
          new Date().toISOString(),

        source:
          "Issue / Outflow"

      }
    );


    /* =========================
       BIN CARD
    ========================= */

    batch.set(
      binRef,
      {

        referenceId,

        inventoryId:
          selectedItem.id,

        medicineName:
          medicineName(selectedItem),

        name:
          medicineName(selectedItem),

        batchNumber:
          batchNumber(selectedItem),

        batch:
          batchNumber(selectedItem),

        date,

        received: 0,

        issued:
          qty,

        balance:
          remainingStock,

        quantity:
          remainingStock,

        unit:
          itemUnit(selectedItem),

        issuedTo:
          department,

        department,

        remark,

        transactionType:
          "ISSUE",

        createdAt:
          new Date().toISOString()

      }
    );


    try {

      await batch.commit();


      /* =========================
         UPDATE ORDER STATUS
      ========================= */

      if (selectedOrderIdForIssue) {

        try {

          await updateDoc(
            doc(
              db,
              "orders",
              selectedOrderIdForIssue
            ),
            {

              status: "Issued",

              issuedReference:
                referenceId,

              issuedAt:
                new Date().toISOString()

            }
          );

        } catch (orderUpdateError) {

          console.error(
            "Order status update error:",
            orderUpdateError
          );

        }

      }


      showMessage(
        `✅ Issue ተሳክቷል።\n${medicineName(selectedItem)}: ${qty} ${itemUnit(selectedItem)} ወደ ${department} ተሰጥቷል።\nBalance: ${remainingStock}`,
        "success"
      );


      issueForm.reset();


      if (issueDate) {
        issueDate.value =
          todayString();
      }


      if (otherDepartmentBox) {
        otherDepartmentBox.style.display =
          "none";
      }


      if (selectedOrderInfo) {

        selectedOrderInfo.style.display =
          "none";

        selectedOrderInfo.innerHTML = "";

      }


      selectedOrderIdForIssue = null;


      updateAvailableStock();


    } catch (error) {

      console.error(
        "Issue save error:",
        error
      );

      showMessage(
        "❌ Issue ማስቀመጥ አልተቻለም።\n" +
        error.message,
        "error"
      );

    }

  }
);


/* =========================================================
   CLEAR ISSUE
========================================================= */

document
  .getElementById("clearIssueBtn")
  ?.addEventListener(
    "click",
    () => {

      issueForm?.reset();

      if (issueDate) {
        issueDate.value =
          todayString();
      }

      if (otherDepartmentBox) {
        otherDepartmentBox.style.display =
          "none";
      }

      if (selectedOrderInfo) {

        selectedOrderInfo.style.display =
          "none";

        selectedOrderInfo.innerHTML = "";

      }

      selectedOrderIdForIssue = null;

      updateAvailableStock();

    }
  );


/* =========================================================
   EXCEL
========================================================= */

document
  .getElementById("exportIssueExcelBtn")
  ?.addEventListener(
    "click",
    () => {

      if (
        typeof XLSX === "undefined"
      ) {

        showMessage(
          "Excel library አልተጫነም። Internet ያረጋግጡ።",
          "error"
        );

        return;
      }


      const rows =
        issueList.map((item) => ({

          "Reference":
            item.referenceId ||
            item.id ||
            "",

          "Date":
            item.issueDate ||
            item.date ||
            "",

          "Medicine Name":
            item.medicineName ||
            item.name ||
            "",

          "Batch No.":
            item.batchNumber ||
            item.batch ||
            "",

          "Issued Quantity":
            Number(
              item.issuedQuantity ||
              item.quantityIssued ||
              0
            ),

          "Unit":
            item.unit || "",

          "Issued To":
            item.issuedTo ||
            item.department ||
            item.ward ||
            "",

          "Previous Stock":
            Number(
              item.previousStock
            ) || 0,

          "Balance":
            Number(
              item.balance ||
              item.remainingStock ||
              0
            ),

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
        "Issue History"
      );


      worksheet["!cols"] = [

        { wch: 18 },
        { wch: 14 },
        { wch: 25 },
        { wch: 15 },
        { wch: 15 },
        { wch: 12 },
        { wch: 25 },
        { wch: 15 },
        { wch: 15 },
        { wch: 30 }

      ];


      XLSX.writeFile(
        workbook,
        `stock-issue-${todayString()}.xlsx`
      );

    }
  );


/* =========================================================
   PRINT
========================================================= */

document
  .getElementById("printIssueBtn")
  ?.addEventListener(
    "click",
    () => window.print()
  );


/* =========================================================
   ONLINE / OFFLINE
========================================================= */

window.addEventListener(
  "online",
  () => {

    showMessage(
      "🟢 Internet connected. Offline changes will sync automatically."
    );

  }
);


window.addEventListener(
  "offline",
  () => {

    showMessage(
      "🟠 Offline mode. Changes are queued and will sync when internet returns."
    );

  }
);


console.log(
  "ISSUE.JS READY: Order + Pick List + Issue + Issue History"
);

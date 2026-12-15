import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails
} from "@firebase/rules-unit-testing";
import {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc
} from "firebase/firestore";

const projectId = "pharmacy-management-syst-7f274";
const rules = readFileSync("firestore.rules", "utf8");

const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: { rules }
});

let failures = 0;

const publicData = {
  medicineName: "Test Medicine",
  strength: "500 mg",
  dosageForm: "Tablet",
  batchNumber: "B-001",
  expiryDate: "2027-12-31",
  language: "English",
  instructions: "Take as directed.",
  frequency: "Twice daily",
  duration: "5 days",
  storage: "Keep dry",
  warnings: "Keep out of reach of children",
  remark: "",
  active: true
};

async function test(name, callback) {
  


try {
    await callback();
    console.log(`PASS: ${name}`);
  } catch (error) {
    failures++;
    console.error(`FAIL: ${name}`);
    console.error(error?.message || error);
  }
}

try {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();

    await setDoc(doc(db, "users/admin-user"), { role: "Admin" });
    await setDoc(doc(db, "users/pharmacist-user"), { role: "Pharmacist" });
    await setDoc(doc(db, "users/other-user"), { role: "Cashier" });

    await setDoc(doc(db, "medicineInstructions/public-qr"), {
      medicineName: "Test Medicine",
      active: true
    });


    await setDoc(doc(db, "publicMedicineInstructions/active-qr"), publicData);
    await setDoc(doc(db, "publicMedicineInstructions/inactive-qr"), {
      ...publicData,
      active: false
    });

    await setDoc(doc(db, "medicineInstructions/admin-delete"), {
      medicineName: "Admin Delete Test",
      active: true
    });

    await setDoc(doc(db, "medicineInstructions/pharmacist-delete"), {
      medicineName: "Pharmacist Delete Test",
      active: true
    });
  });

  const publicDb = testEnv.unauthenticatedContext().firestore();
  const adminDb = testEnv.authenticatedContext("admin-user").firestore();
  const pharmacistDb = testEnv.authenticatedContext("pharmacist-user").firestore();
  const otherDb = testEnv.authenticatedContext("other-user").firestore();
  const noProfileDb = testEnv.authenticatedContext("missing-profile").firestore();

  console.log("\n===== QR PUBLIC ACCESS =====");

  await test("Public QR cannot directly read Firestore documents", async () => {
    await assertFails(
      getDoc(doc(publicDb, "medicineInstructions/public-qr"))
    );
  });

  await test("Public QR collection listing is denied", async () => {
    await assertFails(
      getDocs(collection(publicDb, "medicineInstructions"))
    );
  });

  await test("Public QR can read an active whitelisted instruction", async () => {
    await assertSucceeds(
      getDoc(doc(publicDb, "publicMedicineInstructions/active-qr"))
    );
  });

  await test("Public QR cannot read an inactive instruction", async () => {
    await assertFails(
      getDoc(doc(publicDb, "publicMedicineInstructions/inactive-qr"))
    );
  });

  await test("Public QR cannot list public instructions", async () => {
    await assertFails(
      getDocs(collection(publicDb, "publicMedicineInstructions"))
    );
  });

  await test("Admin can create a valid public instruction", async () => {
    await assertSucceeds(
      setDoc(doc(adminDb, "publicMedicineInstructions/admin-public-test"), publicData)
    );
  });

  await test("Pharmacist can create a valid public instruction", async () => {
    await assertSucceeds(
      setDoc(doc(pharmacistDb, "publicMedicineInstructions/pharmacist-public-test"), publicData)
    );
  });

  await test("Public instruction rejects private extra fields", async () => {
    await assertFails(
      setDoc(doc(adminDb, "publicMedicineInstructions/private-field-test"), {
        ...publicData,
        privateNotes: "Must never be public"
      })
    );
  });

  await test("Unauthorized role cannot create public instructions", async () => {
    await assertFails(
      setDoc(doc(otherDb, "publicMedicineInstructions/unauthorized-test"), publicData)
    );
  });

  console.log("\n===== STAFF ACCESS =====");

  await test("Admin can list medicine instructions", async () => {
    await assertSucceeds(
      getDocs(collection(adminDb, "medicineInstructions"))
    );
  });

  await test("Pharmacist can list medicine instructions", async () => {
    await assertSucceeds(
      getDocs(collection(pharmacistDb, "medicineInstructions"))
    );
  });

  await test("Admin can create and update instructions", async () => {
    const ref = doc(adminDb, "medicineInstructions/admin-write-test");
    await assertSucceeds(setDoc(ref, { medicineName: "Admin Test" }));
    await assertSucceeds(updateDoc(ref, { active: true }));
  });

  await test("Pharmacist can create and update instructions", async () => {
    const ref = doc(pharmacistDb, "medicineInstructions/pharmacist-write-test");
    await assertSucceeds(setDoc(ref, { medicineName: "Pharmacist Test" }));
    await assertSucceeds(updateDoc(ref, { active: true }));
  });

  await test("Admin can delete instructions", async () => {
    await assertSucceeds(
      deleteDoc(doc(adminDb, "medicineInstructions/admin-delete"))
    );
  });

  await test("Pharmacist cannot delete instructions", async () => {
    await assertFails(
      deleteDoc(doc(pharmacistDb, "medicineInstructions/pharmacist-delete"))
    );
  });


  console.log("\n===== PATIENT SECURITY =====");

  const validPatient = {
    patientId: "PAT-TEST-001",
    cardNumber: "CARD-TEST-001",
    name: "Test Patient",
    patientName: "Test Patient",
    phone: "+251911000000",
    age: 35,
    kebele: "01",
    service: "General",
    appointmentDate: "2026-12-20",
    smsConsent: true,
    date: "2026-12-15",
    createdAt: "2026-12-15T10:00:00.000Z",
    createdBy: "pharmacist-user",
    chronicDisease: false,
    chronicDiseaseName: ""
  };

  await test("Pharmacist can create a valid patient", async () => {
    await assertSucceeds(
      setDoc(doc(pharmacistDb, "patients/patient-valid-test"), validPatient)
    );
  });

  await test("Admin can read patients", async () => {
    await assertSucceeds(
      getDoc(doc(adminDb, "patients/patient-valid-test"))
    );
  });

  await test("Patient rejects an invalid age", async () => {
    await assertFails(
      setDoc(doc(pharmacistDb, "patients/patient-invalid-age"), {
        ...validPatient,
        patientId: "PAT-TEST-002",
        cardNumber: "CARD-TEST-002",
        age: 200
      })
    );
  });

  await test("Patient rejects an incorrect createdBy UID", async () => {
    await assertFails(
      setDoc(doc(pharmacistDb, "patients/patient-wrong-owner"), {
        ...validPatient,
        patientId: "PAT-TEST-003",
        cardNumber: "CARD-TEST-003",
        createdBy: "someone-else"
      })
    );
  });

  await test("Other role cannot read patients", async () => {
    await assertFails(
      getDoc(doc(otherDb, "patients/patient-valid-test"))
    );
  });

  console.log("\n===== PURCHASE SECURITY =====");

  const validPurchase = {
    referenceId: "PUR-TEST-001",
    medicineId: "medicine-test",
    inventoryId: "inventory-test",
    medicineName: "Test Medicine",
    name: "Test Medicine",
    batchNumber: "B-TEST-001",
    batch: "B-TEST-001",
    expiryDate: "2027-12-31",
    supplierId: "supplier-test",
    supplierName: "Test Supplier",
    quantity: 2,
    unit: "Box",
    unitPrice: 10,
    totalPrice: 20,
    date: "2026-12-15",
    createdAt: new Date(),
    source: "Purchase Registration"
  };

  await test("Pharmacist can create a valid purchase", async () => {
    await assertSucceeds(
      setDoc(doc(pharmacistDb, "purchases/purchase-valid-test"), validPurchase)
    );
  });

  await test("Purchase rejects an incorrect total price", async () => {
    await assertFails(
      setDoc(doc(pharmacistDb, "purchases/purchase-invalid-total"), {
        ...validPurchase,
        referenceId: "PUR-TEST-002",
        totalPrice: 999
      })
    );
  });

  await test("Purchase records cannot be updated", async () => {
    await assertFails(
      updateDoc(doc(pharmacistDb, "purchases/purchase-valid-test"), {
        quantity: 3
      })
    );
  });

  await test("Other role cannot create purchases", async () => {
    await assertFails(
      setDoc(doc(otherDb, "purchases/purchase-unauthorized"), validPurchase)
    );
  });

  console.log("\n===== UNAUTHORIZED ACCESS =====");

  await test("Other signed-in role cannot list instructions", async () => {
    await assertFails(
      getDocs(collection(otherDb, "medicineInstructions"))
    );
  });

  await test("Other signed-in role cannot create instructions", async () => {
    await assertFails(
      setDoc(doc(otherDb, "medicineInstructions/other-write-test"), {
        medicineName: "Unauthorized Test"
      })
    );
  });

  await test("User without profile cannot list instructions", async () => {
    await assertFails(
      getDocs(collection(noProfileDb, "medicineInstructions"))
    );
  });

} finally {
  await testEnv.cleanup();
  console.log("\n===== TEST SUMMARY =====");
  console.log(`Failures: ${failures}`);
}

if (failures > 0) {
  process.exitCode = 1;
} else {
  console.log("All Firestore Rules tests passed.");
}

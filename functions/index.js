const {setGlobalOptions} = require("firebase-functions");
const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {onSchedule} = require("firebase-functions/v2/scheduler");
const {defineSecret} = require("firebase-functions/params");
const {logger} = require("firebase-functions");
const admin = require("firebase-admin");
const axios = require("axios");

admin.initializeApp();

const db = admin.firestore();

setGlobalOptions({
  maxInstances: 10,
  region: "us-central1",
});

const AFROMESSAGE_API_KEY = defineSecret("AFROMESSAGE_API_KEY");
const AFROMESSAGE_URL = "https://api.afromessage.com/api/send";


async function sendAfroMessage(phone, message) {
  if (!phone || !message) {
    throw new Error("Phone number and message are required.");
  }

  const response = await axios.get(AFROMESSAGE_URL, {
    headers: {
      Authorization: `Bearer ${AFROMESSAGE_API_KEY.value()}`,
      to: phone,
      message: message,
    },
    timeout: 30000,
  });

  return response.data;
}


/*
 * Find the latest dispensing date for a patient.
 */
async function getLastDispensingDate(patientId, cardNumber) {
  try {
    const snapshot = await db.collection("dispensing").get();

    let latestDate = null;

    for (const doc of snapshot.docs) {
      const data = doc.data();

      const recordPatientId = String(
        data.patientId || ""
      ).trim();

      const recordCardNumber = String(
        data.patientCardNumber ||
        data.cardNumber ||
        ""
      ).trim();

      const samePatient =
        (patientId && recordPatientId === patientId) ||
        (cardNumber && recordCardNumber === cardNumber);

      if (!samePatient) {
        continue;
      }

      let dateValue =
        data.date ||
        data.dispensingDate ||
        data.createdAt ||
        null;

      if (!dateValue) {
        continue;
      }

      if (typeof dateValue === "object" && dateValue.toDate) {
        dateValue = dateValue.toDate();
      }

      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) {
        continue;
      }

      if (!latestDate || date > latestDate) {
        latestDate = date;
      }
    }

    if (!latestDate) {
      return "";
    }

    return latestDate.toISOString().split("T")[0];
  } catch (error) {
    logger.error("Could not find last dispensing date", {
      error: error.message,
    });

    return "";
  }
}


/*
 * Manual appointment SMS.
 */
exports.sendAppointmentSMS = onCall(
  {
    secrets: [AFROMESSAGE_API_KEY],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Please sign in before sending SMS."
      );
    }

    const data = request.data || {};

    const patientId = String(
      data.patientId || ""
    ).trim();

    const cardNumber = String(
      data.cardNumber ||
      data.patientCardNumber ||
      ""
    ).trim();

    const phone = String(
      data.phone || ""
    ).trim();

    const patientName = String(
      data.patientName || "Patient"
    ).trim();

    const appointmentDate = String(
      data.appointmentDate || ""
    ).trim();

    const service = String(
      data.service || ""
    ).trim();

    if (!phone) {
      throw new HttpsError(
        "invalid-argument",
        "Patient phone number is required."
      );
    }

    const lastDispensingDate =
      String(
        data.lastDispensingDate || ""
      ).trim() ||
      await getLastDispensingDate(
        patientId,
        cardNumber
      );

    let message = String(
      data.message || ""
    ).trim();

    if (!message) {
      message =
        `ሰላም ${patientName}፣ ` +
        `የመጨረሻ መድኃኒት የወሰዱበት ቀን፦ ` +
        `${lastDispensingDate || "መረጃ የለም"}። ` +
        `ቀጣይ ቀጠሮዎ፦ ` +
        `${appointmentDate || "አልተመዘገበም"}። ` +
        `${service ? `አገልግሎት፦ ${service}። ` : ""}` +
        `እባክዎ በቀጠሮዎ ቀን ` +
        `ወደ ጤና ጣቢያ/ሆስፒታል ይምጡ።`;
    }

    try {
      const result = await sendAfroMessage(
        phone,
        message
      );

      const logRef = await db
        .collection("appointmentReminders")
        .add({
          patientId,
          cardNumber,
          patientName,
          phone,
          appointmentDate,
          lastDispensingDate,
          service,
          reminderType: "manual",
          channel: "sms",
          status: "sent",
          message,
          provider: "AfroMessage",
          providerResponse: result || null,
          sentAt:
            admin.firestore.FieldValue.serverTimestamp(),
          createdAt:
            admin.firestore.FieldValue.serverTimestamp(),
          sentBy: request.auth.uid,
        });

      logger.info("Appointment SMS sent", {
        patientId,
        phone,
        logId: logRef.id,
      });

      return {
        success: true,
        logId: logRef.id,
        message: "SMS sent successfully.",
      };
    } catch (error) {
      logger.error("Appointment SMS failed", {
        patientId,
        phone,
        error:
          error.response?.data ||
          error.message,
      });

      await db
        .collection("appointmentReminders")
        .add({
          patientId,
          cardNumber,
          patientName,
          phone,
          appointmentDate,
          lastDispensingDate,
          service,
          reminderType: "manual",
          channel: "sms",
          status: "failed",
          message,
          provider: "AfroMessage",
          error:
            error.response?.data ||
            error.message,
          createdAt:
            admin.firestore.FieldValue.serverTimestamp(),
          sentBy: request.auth.uid,
        });

      throw new HttpsError(
        "internal",
        "SMS could not be sent."
      );
    }
  }
);


/*
 * Automatic appointment reminders.
 * Sends 3 days before and 1 day before appointment.
 */
exports.sendAutomaticAppointmentReminders = onSchedule(
  {
    schedule: "0 8 * * *",
    timeZone: "Africa/Addis_Ababa",
    secrets: [AFROMESSAGE_API_KEY],
  },
  async () => {
    const now = new Date();

    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const patientsSnapshot =
      await db.collection("patients").get();

    let sent = 0;
    let skipped = 0;
    let failed = 0;

    for (const patientDoc of patientsSnapshot.docs) {
      const patient = patientDoc.data();

        // Automatic appointment SMS is only for chronic patients.
        const isChronicPatient =
          patient.chronicDisease === true ||
          String(patient.chronicDisease || "").toLowerCase() === "true";

        if (!isChronicPatient) {
          skipped++;
          continue;
        }


      if (!patient.appointmentDate) {
        skipped++;
        continue;
      }

      const appointmentDate =
        new Date(patient.appointmentDate);

      if (Number.isNaN(appointmentDate.getTime())) {
        skipped++;
        continue;
      }

      const appointmentDay = new Date(
        appointmentDate.getFullYear(),
        appointmentDate.getMonth(),
        appointmentDate.getDate()
      );

      const daysUntil = Math.round(
        (appointmentDay - today) /
        (1000 * 60 * 60 * 24)
      );

      if (
        daysUntil !== 3 &&
        daysUntil !== 1
      ) {
        skipped++;
        continue;
      }

      const phone =
        patient.phone ||
        patient.phoneNumber ||
        "";

      if (!phone) {
        skipped++;
        continue;
      }

      const patientName =
        patient.name ||
        patient.patientName ||
        "Patient";

      const patientId =
        patient.patientId ||
        patient.cardNumber ||
        patientDoc.id;

      const cardNumber =
        patient.cardNumber ||
        "";

      const service =
        patient.service ||
        patient.serviceType ||
        "";

      const appointmentDateText =
        patient.appointmentDate;

      const lastDispensingDate =
        await getLastDispensingDate(
          patientId,
          cardNumber
        );

      const reminderType =
        `${daysUntil}day`;

      const duplicateSnapshot =
        await db
          .collection("appointmentReminders")
          .where(
            "patientId",
            "==",
            patientId
          )
          .where(
            "appointmentDate",
            "==",
            appointmentDateText
          )
          .where(
            "reminderType",
            "==",
            reminderType
          )
          .where(
            "status",
            "==",
            "sent"
          )
          .limit(1)
          .get();

      if (!duplicateSnapshot.empty) {
        skipped++;
        continue;
      }

      const message =
        `ሰላም ${patientName}፣ ` +
        `የመጨረሻ መድኃኒት የወሰዱበት ቀን፦ ` +
        `${lastDispensingDate || "መረጃ የለም"}። ` +
        `ቀጣይ ቀጠሮዎ፦ ` +
        `${appointmentDateText}። ` +
        `ቀጠሮዎ ሊደርስ ${daysUntil} ቀን ቀርቶታል። ` +
        `${service ? `አገልግሎት፦ ${service}። ` : ""}` +
        `እባክዎ በቀጠሮዎ ቀን ` +
        `ወደ ጤና ጣቢያ/ሆስፒታል ይምጡ።`;

      try {
        const result =
          await sendAfroMessage(
            phone,
            message
          );

        await db
          .collection("appointmentReminders")
          .add({
            patientId,
            cardNumber,
            patientName,
            phone,
            appointmentDate:
              appointmentDateText,
            lastDispensingDate,
            service,
            reminderType,
            daysBefore: daysUntil,
            channel: "sms",
            status: "sent",
            message,
            provider: "AfroMessage",
            providerResponse:
              result || null,
            sentAt:
              admin.firestore.FieldValue.serverTimestamp(),
            createdAt:
              admin.firestore.FieldValue.serverTimestamp(),
          });

        sent++;

        logger.info(
          "Automatic appointment SMS sent",
          {
            patientId,
            phone,
            daysUntil,
          }
        );
      } catch (error) {
        failed++;

        await db
          .collection("appointmentReminders")
          .add({
            patientId,
            cardNumber,
            patientName,
            phone,
            appointmentDate:
              appointmentDateText,
            lastDispensingDate,
            service,
            reminderType,
            daysBefore: daysUntil,
            channel: "sms",
            status: "failed",
            message,
            provider: "AfroMessage",
            error:
              error.response?.data ||
              error.message,
            createdAt:
              admin.firestore.FieldValue.serverTimestamp(),
          });

        logger.error(
          "Automatic appointment SMS failed",
          {
            patientId,
            phone,
            daysUntil,
            error:
              error.response?.data ||
              error.message,
          }
        );
      }
    }

    logger.info(
      "Automatic appointment reminder job completed",
      {
        sent,
        skipped,
        failed,
      }
    );
  }
);

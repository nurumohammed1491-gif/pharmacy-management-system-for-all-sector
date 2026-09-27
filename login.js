import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

import {
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (message) {
      message.style.color = "blue";
      message.textContent = "በማረጋገጥ ላይ...";
    }

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;

      console.log("LOGIN SUCCESS:", user.uid);

      const userRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userRef);

      if (!userDoc.exists()) {
        await setDoc(userRef, {
          role: "pharmacist",
          email: user.email || "",
          createdAt: new Date().toISOString()
        });

        console.log("USER DOCUMENT CREATED:", user.uid);
        localStorage.setItem("userRole", "pharmacist");
      } else {
        const role = String(userDoc.data().role || "pharmacist").toLowerCase();
        localStorage.setItem("userRole", role);
        console.log("USER ROLE:", role);
      }

      if (message) {
        message.style.color = "green";
        message.textContent = "በስኬት ገብተዋል!";
      }

      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 800);

    } catch (error) {
      console.error("LOGIN ERROR:", error);
      console.error("CODE:", error.code);
      console.error("MESSAGE:", error.message);

      if (message) {
        message.style.color = "red";

        if (
          error.code === "auth/invalid-credential" ||
          error.code === "auth/user-not-found" ||
          error.code === "auth/wrong-password"
        ) {
          message.textContent =
            "የተሳሳተ ኢሜይል ወይም የይለፍ ቃል አስገብተዋል።";
        } else {
          message.textContent =
            "ስህተት፡ " + error.message;
        }
      }
    }
  });
}

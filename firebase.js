import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDoa_8nYnQzs7FeE8qOBZVIeTjh4mVAMx8",
  authDomain: "pharmacy-management-syst-7f274.firebaseapp.com",
  projectId: "pharmacy-management-syst-7f274",
  storageBucket: "pharmacy-management-syst-7f274.firebasestorage.app",
  messagingSenderId: "741896260625",
  appId: "1:741896260625:web:180b2eca13bea4339f35b0"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

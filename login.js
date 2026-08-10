import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// 1. የ Firebase Config መረጃዎን እዚህ ይተኩ
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// 2. Firebase ማስጀመር
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const loginForm = document.getElementById('loginForm');
const message = document.getElementById('message');

// 3. Submit ሲደረግ የሚሰራ ኤቨንት
loginForm.addEventListener('submit', (e) => {
  e.preventDefault(); // ገጹ እንዳይደሰስ (Reload እንዳያደርግ) ይከለክላል

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  message.style.color = "blue";
  message.textContent = "በማረጋገጥ ላይ...";

  // 4. በ Firebase Login ማድረግ
  signInWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
      message.style.color = "green";
      message.textContent = "በስኬት ገብተዋል!";
      
      // Login ከተሳካ በኋላ ወደ ሌላ ገጽ እንዲወስደው (ለምሳሌ dashboard.html)
      setTimeout(() => {
        window.location.href = "dashboard.html"; 
      }, 1000);
    })
    .catch((error) => {
      console.error("Error Code:", error.code);
      console.error("Error Message:", error.message);
      message.style.color = "red";
      
      if (
        error.code === 'auth/invalid-credential' || 
        error.code === 'auth/user-not-found' || 
        error.code === 'auth/wrong-password'
      ) {
        message.textContent = "የተሳሳተ ኢሜይል ወይም የይለፍ ቃል አስገብተዋል።";
      } else {
        message.textContent = "ስህተት፡ " + error.message;
      }
    });
});


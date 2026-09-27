const CACHE_NAME = "pharmacy-app-v3";
const APP_FILES = [
  "./",
  "./index.html",
  "./login.html",
  "./dashboard.html",
  "./medicine-registration.html",
  "./medicine-list.html",
  "./patient-registration.html",
  "./patient-list.html",
  "./patient-card.html",
  "./patient-history.html",
  "./dispensing.html",
  "./dispensing-list.html",
  "./report.html",
  "./style.css",
  "./firebase.js",
  "./patient-card.js",
  "./manifest.json",
  "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js",
  "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js",
  "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js"
];

// INSTALL & CACHE ASSETS
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_FILES);
    })
  );
  self.skipWaiting();
});

// ACTIVATE & CLEAN OLD CACHES
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// FETCH WITH NETWORK-FIRST STRATEGY (FALLBACK TO CACHE)
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  // Skip Firestore WebChannel / Google API calls from Service Worker cache
  if (event.request.url.includes("firestore.googleapis.com")) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.headers.get("accept")?.includes("text/html")) {
            return caches.match("./index.html");
          }
        });
      })
  );
});


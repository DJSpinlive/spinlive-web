/* global firebase, importScripts, clients */
/* eslint-disable no-restricted-globals */

/** Firebase Cloud Messaging service worker. */

/* Public web config; keep in sync with FIREBASE_CONFIG in src/utilities/constants.ts. */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDhLm7XgM4j3nnp6bhUze3dyiI6jvQtzc4",
  authDomain: "spinlive-64783.firebaseapp.com",
  projectId: "spinlive-64783",
  storageBucket: "spinlive-64783.firebasestorage.app",
  messagingSenderId: "535072553822",
  appId: "1:535072553822:web:639183b7f935d26b80edcf",
};

/** Same fallback order as the app's `notificationHref` (push data has no `type`). */
function routeFor(data) {
  const d = data || {};
  if (d.type === "stream.started" && d.stream_id) return `/live/${d.stream_id}`;
  if (d.booking_id) return `/bookings/${d.booking_id}`;
  if (d.stream_id) return `/live/${d.stream_id}`;
  if (d.payout_id || d.transaction_id) return "/profile/payment";
  return "/notifications";
}

/* Registered before the Firebase import so it handles clicks first. */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = event.notification.data || {};
  const data = (raw.FCM_MSG && raw.FCM_MSG.data) || raw;
  const url = new URL(routeFor(data), self.location.origin).href;
  event.stopImmediatePropagation();
  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) => {
        const existing = windows.find((w) =>
          w.url.startsWith(self.location.origin)
        );
        if (existing) {
          existing.postMessage({ type: "spinlive:push-clicked" });
          return existing
            .focus()
            .then((w) => (w ? w.navigate(url) : undefined));
        }
        return clients.openWindow(url);
      })
  );
});

importScripts(
  "https://www.gstatic.com/firebasejs/12.12.0/firebase-app-compat.js"
);
importScripts(
  "https://www.gstatic.com/firebasejs/12.12.0/firebase-messaging-compat.js"
);

{
  firebase.initializeApp(FIREBASE_CONFIG);
  const messaging = firebase.messaging();

  /* Messages with a `notification` block are shown by FCM itself; show data-only ones here. */
  messaging.onBackgroundMessage((payload) => {
    if (payload.notification) return undefined;
    const data = payload.data || {};
    return self.registration.showNotification(data.title || "SpinLive", {
      body: data.body || "",
      icon: "/spinlive-mark.svg",
      data,
    });
  });
}

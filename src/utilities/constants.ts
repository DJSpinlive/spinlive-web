// Cookie names used by the API client and middleware (keep in sync)
export const AUTH_COOKIE_NAMES = {
  token: "auth_token",
  refreshToken: "refresh_token",
} as const;

// Environment — add keys here only when something in the app imports them
export const ENV_VARS = {
  API_URL:
    process.env.NEXT_PUBLIC_API_URL || "https://api.spinlivepro.com/api/v1",
  /** Payments are disabled in the UI when this is empty. */
  STRIPE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? "",
} as const;

/** Firebase web app config (public by design; keep in sync with public/firebase-messaging-sw.js). */
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDhLm7XgM4j3nnp6bhUze3dyiI6jvQtzc4",
  authDomain: "spinlive-64783.firebaseapp.com",
  projectId: "spinlive-64783",
  storageBucket: "spinlive-64783.firebasestorage.app",
  messagingSenderId: "535072553822",
  appId: "1:535072553822:web:639183b7f935d26b80edcf",
} as const;

/** Web push certificate (Cloud Messaging > Web configuration). */
export const FIREBASE_VAPID_KEY =
  "BCMvJxJZ1yqj1JN2f6o1TQHuZYMGVZrzRHxJZn3fm8B2vCSEJyg_mAAQ3rXen3RPQ-IR0q1iOhZCggz2LJM8AB4";

/** Support inbox (same address as the Terms page). */
export const SUPPORT_EMAIL = "support@spinlivepro.com";

/** T&C version sent at sign-up; bump with the terms page's "last updated" date. */
export const TERMS_VERSION = "2026-09-19";

export const BASE_PATHS = {
  USER_SERVICE: "/users",
  STREAMS_SERVICE: "/streams",
  AUTH_SERVICE: "/auth",
  NOTIFICATION_SERVICE: "/notifications",
  BOOKINGS_SERVICE: "/bookings",
  CHAT_SERVICE: "/chat",
  PAYMENTS_SERVICE: "/payments",
  SESSIONS_SERVICE: "/sessions",
};

"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type Unsubscribe,
} from "firebase/messaging";

import { FIREBASE_CONFIG, FIREBASE_VAPID_KEY } from "@/utilities/constants";

/** Last token registered with the API; needed to unregister on logout. */
const TOKEN_STORAGE_KEY = "spinlive_push_token";

export async function isPushAvailable(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    return false;
  }
  return isSupported().catch(() => false);
}

export function pushPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function firebaseApp() {
  return getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
}

async function swRegistration(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register("/firebase-messaging-sw.js", {
    scope: "/firebase-cloud-messaging-push-scope",
  });
}

/** Returns the FCM token, or null if unavailable or permission isn't granted. */
export async function getPushToken(): Promise<string | null> {
  if (!(await isPushAvailable())) return null;
  if (Notification.permission !== "granted") return null;
  const token = await getToken(getMessaging(firebaseApp()), {
    vapidKey: FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: await swRegistration(),
  });
  return token || null;
}

/** Must run from a user gesture (Safari). */
export async function requestPushPermission(): Promise<NotificationPermission> {
  if (!(await isPushAvailable())) return "denied";
  return Notification.requestPermission();
}

/** Foreground messages: FCM doesn't show these, so let the app refresh. */
export async function onForegroundPush(
  handler: () => void
): Promise<Unsubscribe | null> {
  if (!(await isPushAvailable())) return null;
  return onMessage(getMessaging(firebaseApp()), handler);
}

export function getStoredPushToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function storePushToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Storage blocked: logout just can't unregister this device.
  }
}

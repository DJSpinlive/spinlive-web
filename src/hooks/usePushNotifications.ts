"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getPushToken,
  isPushAvailable,
  onForegroundPush,
  pushPermission,
  requestPushPermission,
  storePushToken,
} from "@/lib/push";
import { useRegisterNotificationDeviceMutation } from "@/store/api";
import { baseSlice } from "@/store/api/apiSlice";
import { useAppDispatch } from "@/store/hooks";

export type PushStatus =
  | "loading"
  | "unavailable"
  | "default"
  | "granted"
  | "denied";

/** Registers this browser for push and keeps the feed fresh when pushes arrive. */
export function usePushNotifications({ listen = false } = {}) {
  const dispatch = useAppDispatch();
  const [registerDevice] = useRegisterNotificationDeviceMutation();
  const [status, setStatus] = useState<PushStatus>("loading");

  /** Upsert on every start; the token can change between visits. */
  const register = useCallback(async () => {
    const token = await getPushToken();
    if (!token) return;
    await registerDevice({ token, platform: "web" }).unwrap();
    storePushToken(token);
  }, [registerDevice]);

  useEffect(() => {
    let cancelled = false;
    isPushAvailable().then((ok) => {
      if (cancelled) return;
      const perm = pushPermission();
      setStatus(ok && perm !== "unsupported" ? perm : "unavailable");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!listen || status !== "granted") return undefined;
    register().catch(() => undefined);

    const refresh = () =>
      dispatch(baseSlice.util.invalidateTags(["Notifications"]));
    let unsubscribe: (() => void) | null = null;
    onForegroundPush(refresh).then((u) => {
      unsubscribe = u;
    });
    const onSwMessage = (e: MessageEvent<{ type?: string } | null>) => {
      if (e.data?.type === "spinlive:push-clicked") refresh();
    };
    navigator.serviceWorker?.addEventListener("message", onSwMessage);
    return () => {
      unsubscribe?.();
      navigator.serviceWorker?.removeEventListener("message", onSwMessage);
    };
  }, [listen, status, register, dispatch]);

  /** Call from a click: browsers require a user gesture to ask. */
  const enable = useCallback(async () => {
    const perm = await requestPushPermission();
    setStatus(perm);
    if (perm === "granted" && !listen) await register();
  }, [listen, register]);

  return { status, enable };
}

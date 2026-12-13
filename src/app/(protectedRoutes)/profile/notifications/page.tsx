"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ToggleSettingRow } from "@/components/ui/toggle";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import {
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} from "@/store/api";
import type {
  NotificationPreferences,
  PreferenceCategory,
} from "@/types/notifications.types";
import { getErrorMessage } from "@/utilities/helpers";

type Channel = "push" | "email";

/** Global switches only silence these; transactional ignores them. */
const GLOBAL_SCOPED: PreferenceCategory[] = ["account", "live", "social"];

const SECTIONS: {
  title: string;
  description: string;
  categories: PreferenceCategory[];
}[] = [
  {
    title: "Live & social",
    description: "Go-live alerts, song requests, mentions and new followers.",
    categories: ["live", "social"],
  },
  {
    title: "Bookings & payments",
    description:
      "Requests, quotes, reminders, receipts and payouts. These always appear in your in-app feed.",
    categories: ["transactional"],
  },
  {
    title: "Account",
    description: "Stream status, payout account and other account updates.",
    categories: ["account"],
  },
];

/** A missing switch means on. */
function isOn(
  prefs: NotificationPreferences,
  category: PreferenceCategory,
  channel: Channel
): boolean {
  const cat = prefs.category_channels?.[category]?.[channel] !== false;
  if (!GLOBAL_SCOPED.includes(category)) return cat;
  return prefs[channel] !== false && cat;
}

/** Returns the full object to PUT (it replaces everything). */
function withSwitch(
  prefs: NotificationPreferences,
  categories: PreferenceCategory[],
  channel: Channel,
  value: boolean
): NotificationPreferences {
  const channels = { ...(prefs.category_channels ?? {}) };
  const next: NotificationPreferences = {
    ...prefs,
    category_channels: channels,
  };

  /* Turning a scoped category on while the global switch is off: lift the
     global switch, but pin the other scoped categories to what they were. */
  if (
    value &&
    prefs[channel] === false &&
    categories.some((c) => GLOBAL_SCOPED.includes(c))
  ) {
    GLOBAL_SCOPED.filter((c) => !categories.includes(c)).forEach((c) => {
      channels[c] = { ...(channels[c] ?? {}), [channel]: false };
    });
    next[channel] = true;
  }

  categories.forEach((c) => {
    channels[c] = { ...(channels[c] ?? {}), [channel]: value };
  });
  return next;
}

export default function NotificationSettingsPage() {
  const {
    data: prefs,
    isLoading,
    isError,
    refetch,
  } = useGetNotificationPreferencesQuery();
  const [save, { isLoading: saving }] =
    useUpdateNotificationPreferencesMutation();
  const [error, setError] = useState<string | null>(null);
  const { status: pushStatus, enable: enablePush } = usePushNotifications();
  const [enablingPush, setEnablingPush] = useState(false);

  const handleEnablePush = async () => {
    setEnablingPush(true);
    setError(null);
    try {
      await enablePush();
    } catch {
      setError("Could not turn on browser notifications.");
    } finally {
      setEnablingPush(false);
    }
  };

  let pushNote: string | null = null;
  if (pushStatus === "granted") pushNote = "On for this browser.";
  else if (pushStatus === "denied") {
    pushNote =
      "Blocked. Allow notifications for this site in your browser settings.";
  } else if (pushStatus === "unavailable") {
    pushNote = "Not available in this browser.";
  }

  const toggle = async (
    categories: PreferenceCategory[],
    channel: Channel,
    value: boolean
  ) => {
    if (!prefs) return;
    setError(null);
    try {
      await save(withSwitch(prefs, categories, channel, value)).unwrap();
    } catch (e) {
      setError(
        getErrorMessage(e, { fallbackMessage: "Could not save your settings." })
      );
    }
  };

  let body;
  if (isLoading) {
    body = (
      <div className="flex justify-center py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#8b5cf6] border-t-transparent" />
      </div>
    );
  } else if (isError || !prefs) {
    body = (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="font-semibold text-white">Could not load settings</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-xl bg-[#8b5cf6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7c3aed]"
        >
          Retry
        </button>
      </div>
    );
  } else {
    body = (
      <div className="space-y-5">
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-[#f87171]/50 bg-[#3c1f2a]/60 px-3 py-2 text-sm text-[#fecaca]"
          >
            {error}
          </p>
        ) : null}

        {pushStatus !== "loading" ? (
          <section className="rounded-2xl border border-[#1e2536] bg-[#0d1117] p-5">
            <h2 className="text-lg font-bold text-white">
              Browser notifications
            </h2>
            <p className="mt-1 text-sm text-[#9da8bf]">
              {pushNote ??
                "Get alerts on this device even when SpinLive isn't open."}
            </p>
            {pushStatus === "default" ? (
              <button
                type="button"
                disabled={enablingPush}
                onClick={handleEnablePush}
                className="mt-4 rounded-xl bg-[#8b5cf6] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#7c3aed] disabled:opacity-50"
              >
                {enablingPush ? "Turning on…" : "Turn on"}
              </button>
            ) : null}
          </section>
        ) : null}

        {SECTIONS.map((section) => (
          <section
            key={section.title}
            className="rounded-2xl border border-[#1e2536] bg-[#0d1117] px-5 py-3"
          >
            <h2 className="pt-2 text-lg font-bold text-white">
              {section.title}
            </h2>
            <p className="text-sm text-[#9da8bf]">{section.description}</p>
            {(["push", "email"] as Channel[]).map((channel, i) => (
              <ToggleSettingRow
                key={channel}
                title={channel === "push" ? "Push" : "Email"}
                checked={section.categories.every((c) =>
                  isOn(prefs, c, channel)
                )}
                disabled={saving}
                withDivider={i > 0}
                onCheckedChange={(v) => toggle(section.categories, channel, v)}
              />
            ))}
          </section>
        ))}

        <p className="px-1 text-sm text-[#9da8bf]">
          Security alerts, such as a password change, and payment disputes are
          always sent.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg pb-10">
      <div className="mb-6 flex items-center gap-3">
        <Link
          href="/profile"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#1e2536] bg-[#0d1117] transition hover:border-[#2d3548]"
          aria-label="Back to profile"
        >
          <ArrowLeft className="h-5 w-5 text-white" />
        </Link>
        <h1 className="text-xl font-bold text-white">Notifications</h1>
      </div>
      {body}
    </div>
  );
}

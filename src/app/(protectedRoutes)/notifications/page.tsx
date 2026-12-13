"use client";

import { Radio, UserPlus, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { BellIcon, CalendarIcon, ShieldCheckIcon } from "@/components/assets";
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "@/store/api";
import type { AppNotification } from "@/types/notifications.types";
import {
  notificationHref,
  notificationIconKind,
} from "@/utilities/notification-helpers";

type TabType = "all" | "unread";

const FEED_LIMIT = 200;

function NotificationIcon({ notification }: { notification: AppNotification }) {
  const cls = "h-6 w-6";
  let icon;
  switch (notificationIconKind(notification)) {
    case "booking":
      icon = <CalendarIcon className={`${cls} text-[#8b5cf6]`} />;
      break;
    case "live":
      icon = <Radio className={`${cls} text-red-400`} />;
      break;
    case "money":
      icon = <Wallet className={`${cls} text-emerald-400`} />;
      break;
    case "social":
      icon = <UserPlus className={`${cls} text-sky-400`} />;
      break;
    default:
      icon = <ShieldCheckIcon className={`${cls} text-[#9ca3af]`} />;
  }
  return (
    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-[#1a2234]">
      {icon}
    </div>
  );
}

function NotificationItem({
  notification,
  onOpen,
}: {
  notification: AppNotification;
  onOpen: (_n: AppNotification) => void;
}) {
  const isLive = notification.type === "stream.started";
  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className="flex w-full items-start gap-4 p-4 text-left transition hover:bg-[#141a24]"
    >
      <NotificationIcon notification={notification} />
      <div className="min-w-0 flex-1">
        <h3
          className={`text-white ${notification.is_read ? "font-medium" : "font-semibold"}`}
        >
          {notification.title}
        </h3>
        <p className="mt-0.5 text-sm leading-relaxed text-[#9ca3af]">
          {notification.body}
        </p>
      </div>
      <div className="flex items-center gap-3">
        {isLive ? (
          <span className="rounded-full bg-[#8b5cf6] px-4 py-1.5 text-sm font-semibold text-white">
            Join
          </span>
        ) : null}
        {!notification.is_read ? (
          <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full bg-[#8b5cf6]" />
        ) : null}
      </div>
    </button>
  );
}

export default function NotificationsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("all");

  const {
    data: notifications = [],
    isLoading,
    isError,
    refetch,
  } = useGetNotificationsQuery(
    { limit: FEED_LIMIT },
    { refetchOnMountOrArgChange: true, refetchOnFocus: true }
  );
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAll }] =
    useMarkAllNotificationsReadMutation();

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const filtered =
    activeTab === "all"
      ? notifications
      : notifications.filter((n) => !n.is_read);

  const handleOpen = (n: AppNotification) => {
    if (!n.is_read) markRead(n.id);
    const href = notificationHref(n.type, n.data);
    if (href) router.push(href);
  };

  const tabClass = (tab: TabType) =>
    `rounded-full px-4 py-2 text-sm font-medium transition ${
      activeTab === tab
        ? "bg-white text-[#0d1117]"
        : "bg-[#1a2234] text-[#9ca3af] hover:bg-[#242f44] hover:text-white"
    }`;

  let content;
  if (isLoading) {
    content = (
      <div className="flex justify-center py-16">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#8b5cf6] border-t-transparent" />
      </div>
    );
  } else if (isError) {
    content = (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="font-semibold text-white">Could not load notifications</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-xl bg-[#8b5cf6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7c3aed]"
        >
          Retry
        </button>
      </div>
    );
  } else if (filtered.length === 0) {
    content = (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#1a2234]">
          <BellIcon className="h-8 w-8 text-[#6b7280]" />
        </div>
        <h3 className="mb-1 text-lg font-semibold text-white">
          No notifications
        </h3>
        <p className="text-sm text-[#6b7280]">
          {activeTab === "all"
            ? "Booking updates and live alerts will appear here."
            : "No unread notifications."}
        </p>
      </div>
    );
  } else {
    content = filtered.map((n) => (
      <NotificationItem key={n.id} notification={n} onOpen={handleOpen} />
    ));
  }

  return (
    <div className="pb-10">
      <div className="mb-6">
        <Link
          href="/home"
          className="flex items-center gap-2 text-sm text-[#8b95b0] transition hover:text-white"
        >
          ← Back
        </Link>
        <div className="mt-3 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold text-white">Notifications</h1>
          <Link
            href="/profile/notifications"
            className="text-sm text-[#8b95b0] transition hover:text-white"
          >
            Settings
          </Link>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={tabClass("all")}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("unread")}
          className={tabClass("unread")}
        >
          Unread {unreadCount > 0 && `(${unreadCount})`}
        </button>
        {unreadCount > 0 ? (
          <button
            type="button"
            disabled={markingAll}
            onClick={() => markAllRead()}
            className="ml-auto text-sm font-medium text-[#8b5cf6] transition hover:text-[#a78bfa] disabled:opacity-50"
          >
            {markingAll ? "Marking…" : "Mark all read"}
          </button>
        ) : null}
      </div>

      <div className="divide-y divide-[#1e2536] overflow-hidden rounded-2xl border border-[#1e2536] bg-[#0d1117]">
        {content}
      </div>
    </div>
  );
}

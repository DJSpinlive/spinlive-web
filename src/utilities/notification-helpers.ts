import type {
  AppNotification,
  NotificationData,
} from "@/types/notifications.types";

function str(v: unknown): string | undefined {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s || undefined;
}

/** Web route for a notification; falls back to inferring from IDs (push has no `type`). */
export function notificationHref(
  type: string | undefined,
  data: NotificationData = {}
): string | null {
  const streamId = str(data.stream_id);
  const bookingId = str(data.booking_id);

  switch (type) {
    case "user.password_changed":
      return "/profile/password";
    case "stream.ended":
    case "stream.dropped":
    case "stream.resumed":
    case "stream.recording_ready":
      return null;
    case "payout.completed":
    case "payout.failed":
    case "payout.bank_failed":
    case "connect.account.status_changed":
    case "payment.dispute_opened":
    case "tip.completed":
      return "/profile/payment";
    default:
      break;
  }

  if (type?.startsWith("subscription.")) return "/profile/payment";
  if (
    (type === "stream.started" || data.type === "stream.started") &&
    streamId
  ) {
    return `/live/${streamId}`;
  }
  if (bookingId) return `/bookings/${bookingId}`;
  if (streamId) return `/live/${streamId}`;
  if (str(data.payout_id) || str(data.transaction_id)) {
    return "/profile/payment";
  }
  return null;
}

export type NotificationIconKind =
  | "booking"
  | "live"
  | "money"
  | "social"
  | "account";

export function notificationIconKind(n: AppNotification): NotificationIconKind {
  const t = n.type;
  if (t.startsWith("booking.")) return "booking";
  if (t.startsWith("stream.") || t.startsWith("chat.")) return "live";
  if (
    t.startsWith("tip.") ||
    t.startsWith("payment.") ||
    t.startsWith("payout.") ||
    t.startsWith("subscription.") ||
    t.startsWith("connect.")
  ) {
    return "money";
  }
  if (t === "user.followed") return "social";
  return "account";
}

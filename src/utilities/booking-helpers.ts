import type {
  AvailabilityWindow,
  BlockedSlot,
  Booking,
  BookingAvailability,
} from "@/types/bookings.types";

/** Parses `HH:MM:SS` or `HH:MM` to minutes since local midnight (seconds rounded into minutes). */
export function parseTimeOfDayToMinutes(timeOfDay: string): number {
  const [hh = "0", mm = "0", ss = "0"] = timeOfDay
    .split(":")
    .map((part) => part.trim());
  const h = Number(hh);
  const m = Number(mm);
  const s = Number(ss);
  if (Number.isNaN(h + m + s)) return 0;
  return h * 60 + m + Math.round(s / 60);
}

export type BookingListTab = "upcoming" | "pending" | "past";

const PENDING: Booking["status"][] = [
  "pending_dj_review",
  "awaiting_end_user_confirmation",
  "awaiting_payment",
];

const PAST_STATUSES: Booking["status"][] = [
  "completed",
  "declined_by_end_user",
  "declined_by_dj",
  "cancelled_by_user",
  "cancelled_by_dj",
  "cancelled_by_admin",
];

export function parseBookingStart(b: Booking): Date {
  const [y, m, d] = b.eventDate.split("-").map(Number);
  const minutes = parseTimeOfDayToMinutes(b.startTime);
  const start = new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
  start.setMinutes(minutes);
  return start;
}

export function parseBookingEnd(b: Booking): Date {
  const start = parseBookingStart(b);
  const [y, m, d] = b.eventDate.split("-").map(Number);
  const end = new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
  end.setMinutes(parseTimeOfDayToMinutes(b.endTime));
  if (end.getTime() <= start.getTime()) {
    end.setDate(end.getDate() + 1);
  }
  return end;
}

/** An unaccepted request whose event start has passed can no longer happen. */
export function isBookingRequestExpired(b: Booking, now = new Date()): boolean {
  return PENDING.includes(b.status) && parseBookingStart(b) <= now;
}

export function bookingListTab(b: Booking, now = new Date()): BookingListTab {
  if (PENDING.includes(b.status)) {
    return isBookingRequestExpired(b, now) ? "past" : "pending";
  }
  if (PAST_STATUSES.includes(b.status)) {
    return "past";
  }
  if (b.status === "confirmed") {
    return parseBookingEnd(b) < now ? "past" : "upcoming";
  }
  return "past";
}

export function humanizeEventType(eventType: string): string {
  const t = eventType.trim();
  if (!t) return "Event";
  return t.replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatBookingDateTile(b: Booking): {
  month: string;
  day: string;
} {
  const d = parseBookingStart(b);
  return {
    month: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: d.getDate().toString().padStart(2, "0"),
  };
}

export function formatBookingTimeRange(b: Booking): string {
  const a = parseBookingStart(b);
  const z = parseBookingEnd(b);
  const opts: Intl.DateTimeFormatOptions = {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  };
  return `${a.toLocaleTimeString("en-US", opts)} – ${z.toLocaleTimeString("en-US", opts)}`;
}

export function formatBookingWhenLine(b: Booking): string {
  const d = parseBookingStart(b);
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatBookingLocation(b: Booking): string {
  if (b.locationType === "virtual") {
    const v = b.venueName?.trim() || b.venueAddress?.trim();
    return v || "Virtual";
  }
  const name = b.venueName?.trim();
  const addr = b.venueAddress?.trim();
  if (name && addr) return `${name}, ${addr}`;
  return name || addr || "Location TBD";
}

export function formatBookingMoney(
  amount: number | null | undefined,
  currency: string
): string {
  if (amount == null || Number.isNaN(amount)) {
    return "—";
  }
  const code = (currency || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

export type BookingUiStatus =
  | "confirmed"
  | "pending"
  | "completed"
  | "cancelled";

export function bookingUiStatus(b: Booking): BookingUiStatus {
  if (isBookingRequestExpired(b)) return "cancelled";
  if (PENDING.includes(b.status)) return "pending";
  if (b.status === "confirmed") return "confirmed";
  if (b.status === "completed") return "completed";
  return "cancelled";
}

export function bookingStatusLabel(status: Booking["status"]): string {
  switch (status) {
    case "pending_dj_review":
      return "Awaiting DJ";
    case "awaiting_end_user_confirmation":
      return "Awaiting your confirmation";
    case "awaiting_payment":
      return "Payment due";
    case "confirmed":
      return "Confirmed";
    case "completed":
      return "Completed";
    case "declined_by_end_user":
      return "Declined";
    case "declined_by_dj":
      return "Declined by DJ";
    case "cancelled_by_user":
      return "Cancelled";
    case "cancelled_by_dj":
      return "Cancelled by DJ";
    case "cancelled_by_admin":
      return "Cancelled";
    default:
      return status;
  }
}

export function bookingStatusHeadline(b: Booking): string {
  if (isBookingRequestExpired(b)) return "Expired";
  return bookingStatusLabel(b.status);
}

/** Human label for who changed a booking's status. */
export function bookingActorLabel(role: string | null | undefined): string {
  switch (role) {
    case "end_user":
      return "you";
    case "dj":
      return "the DJ";
    case "admin":
      return "SpinLive support";
    case "system":
      return "SpinLive";
    default:
      return "";
  }
}

export function inferLocationType(
  location: string
): "virtual" | "venue" | "hybrid" {
  const l = location.toLowerCase();
  if (
    /https?:\/\//.test(l) ||
    l.includes("zoom") ||
    l.includes("meet.google") ||
    l.includes("teams.microsoft") ||
    l.includes("hybrid")
  ) {
    return "virtual";
  }
  return "venue";
}

/** 12h locale label used for DJ availability slot pills. */
export function formatMinutesFromMidnightPickLabel(
  minutesFromMidnight: number
): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const clamped = Math.min(Math.max(minutesFromMidnight, 0), 24 * 60 - 1);
  d.setMinutes(clamped);
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/** Half-open comparison: spans `[start, end)`. */
export function timeIntervalsOverlapHalfOpen(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

interface BusyMinuteInterval {
  start: number;
  end: number;
  kind: "booked" | "blocked";
}

/** Booked listed before blocked — first overlapping reason wins when using `.find()`. */
export function busyIntervalsFromBookedAndBlockedSlots(
  booked: AvailabilityWindow[] | undefined,
  blocked: BlockedSlot[] | undefined
): BusyMinuteInterval[] {
  const out: BusyMinuteInterval[] = [];
  booked?.forEach((w) => {
    const s = parseTimeOfDayToMinutes(w.startTime);
    const e = parseTimeOfDayToMinutes(w.endTime);
    if (e > s) out.push({ start: s, end: e, kind: "booked" });
  });
  blocked?.forEach((w) => {
    const s = parseTimeOfDayToMinutes(w.startTime);
    const e = parseTimeOfDayToMinutes(w.endTime);
    if (e > s) out.push({ start: s, end: e, kind: "blocked" });
  });
  return out;
}

export interface AvailabilitySlotPick {
  startMinutesFromMidnight: number;
  label: string;
  disabled: boolean;
  disabledReason?: "booked" | "blocked" | "past" | "requested";
}

export const DEFAULT_BOOKING_SLOT_START_INTERVAL_MINUTES = 60;

/**
 * Build start-time picks from every window in `BookingAvailability.availableSlots`
 * (a DJ can have several windows on one day). Each candidate is checked against
 * booked/blocked overlaps, the viewer's own open requests, and the current time.
 */
export function buildAvailabilitySlotPicks(
  availability:
    | Pick<
        BookingAvailability,
        "availableSlots" | "bookedSlots" | "blockedSlots"
      >
    | undefined
    | null,
  options: {
    bookingDurationMinutes: number;
    slotStartIntervalMinutes?: number;
    /** Starts before this minute of the day are disabled (today). */
    earliestStartMinute?: number;
    /** The viewer's own open requests for this DJ on this date. */
    requestedSlots?: AvailabilityWindow[];
  }
): AvailabilitySlotPick[] {
  const slotStep =
    options.slotStartIntervalMinutes ??
    DEFAULT_BOOKING_SLOT_START_INTERVAL_MINUTES;
  const windows = availability?.availableSlots ?? [];
  const { bookingDurationMinutes } = options;
  if (!windows.length || bookingDurationMinutes < 1) return [];

  const busy = busyIntervalsFromBookedAndBlockedSlots(
    availability?.bookedSlots,
    availability?.blockedSlots
  );
  const requested = (options.requestedSlots ?? [])
    .map((w) => ({
      start: parseTimeOfDayToMinutes(w.startTime),
      end: parseTimeOfDayToMinutes(w.endTime),
    }))
    .map((w) => ({ ...w, end: w.end > w.start ? w.end : 24 * 60 }));

  const picks = new Map<number, AvailabilitySlotPick>();

  windows.forEach((window) => {
    const rangeStart = parseTimeOfDayToMinutes(window.startTime);
    let rangeEnd = parseTimeOfDayToMinutes(window.endTime);
    /* "23:59" means end of day. */
    if (rangeEnd >= 24 * 60 - 1) rangeEnd = 24 * 60;
    if (rangeEnd <= rangeStart) return;

    const usable = rangeEnd - rangeStart;
    if (usable < bookingDurationMinutes) return;
    const count = Math.floor((usable - bookingDurationMinutes) / slotStep) + 1;

    for (let i = 0; i < count; i += 1) {
      const bookingStart = rangeStart + i * slotStep;
      const bookingEnd = bookingStart + bookingDurationMinutes;
      if (!picks.has(bookingStart)) {
        const blocking = busy.find((chunk) =>
          timeIntervalsOverlapHalfOpen(
            bookingStart,
            bookingEnd,
            chunk.start,
            chunk.end
          )
        );
        const isRequested = requested.some((r) =>
          timeIntervalsOverlapHalfOpen(bookingStart, bookingEnd, r.start, r.end)
        );
        const isPast =
          options.earliestStartMinute != null &&
          bookingStart < options.earliestStartMinute;
        let disabledReason: AvailabilitySlotPick["disabledReason"];
        if (isPast) disabledReason = "past";
        else if (blocking) disabledReason = blocking.kind;
        else if (isRequested) disabledReason = "requested";

        picks.set(bookingStart, {
          startMinutesFromMidnight: bookingStart,
          label: formatMinutesFromMidnightPickLabel(bookingStart),
          disabled: Boolean(disabledReason),
          disabledReason,
        });
      }
    }
  });

  return Array.from(picks.values()).sort(
    (x, y) => x.startMinutesFromMidnight - y.startMinutesFromMidnight
  );
}

/** Statuses that still hold a slot (an open request or a confirmed booking). */
export const SLOT_HOLDING_STATUSES: Booking["status"][] = [
  "pending_dj_review",
  "awaiting_end_user_confirmation",
  "awaiting_payment",
  "confirmed",
];

/** Short label for the viewer's IANA time zone, e.g. "WAT (Africa/Lagos)". */
export function localTimeZoneLabel(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const short =
    new Intl.DateTimeFormat("en-US", { timeZoneName: "short" })
      .formatToParts(new Date())
      .find((part) => part.type === "timeZoneName")?.value ?? "";
  return short && short !== zone ? `${short} (${zone})` : zone;
}

export function buildTimeParts(d: Date): {
  hour: number;
  minute: number;
  second: number;
  nano: number;
} {
  return {
    hour: d.getHours(),
    minute: d.getMinutes(),
    second: d.getSeconds(),
    nano: 0,
  };
}

/** Local time on the given date, `HH:MM:SS` (booking API body). */
export function formatLocalTimeHHMMSS(d: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Local `{eventDate ISO}` midnight + minutes from midnight (same pattern as `parseBookingStart`). */
export function bookingLocalStartFromEventIsoAndMinuteOfDay(
  eventDateIso: string,
  minuteOfDay: number
): Date {
  const [y, m, d] = eventDateIso.split("-").map(Number);
  const start = new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
  start.setMinutes(minuteOfDay);
  return start;
}

export function addMinutesToLocalDate(date: Date, deltaMinutes: number): Date {
  return new Date(date.getTime() + deltaMinutes * 60_000);
}

export function toBookingEventDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const CANCELLABLE: Booking["status"][] = [
  "pending_dj_review",
  "awaiting_end_user_confirmation",
  "awaiting_payment",
  "confirmed",
];

export function bookingCanCancel(b: Booking): boolean {
  return CANCELLABLE.includes(b.status) && !isBookingRequestExpired(b);
}

/** Join opens 15 min before start and closes 15 min after end. */
export const BOOKING_CALL_JOIN_WINDOW_MINUTES = 15;

/** Confirmed virtual/hybrid bookings get a call; the server enforces this too. */
export function bookingHasCall(b: Booking): boolean {
  return (
    b.status === "confirmed" &&
    (b.locationType === "virtual" || b.locationType === "hybrid")
  );
}

export function bookingCallWindow(b: Booking): {
  opensAt: Date;
  closesAt: Date;
} {
  const pad = BOOKING_CALL_JOIN_WINDOW_MINUTES;
  return {
    opensAt: addMinutesToLocalDate(parseBookingStart(b), -pad),
    closesAt: addMinutesToLocalDate(parseBookingEnd(b), pad),
  };
}

export function bookingCanJoinCall(b: Booking, now = new Date()): boolean {
  if (!bookingHasCall(b)) return false;
  const { opensAt, closesAt } = bookingCallWindow(b);
  return now >= opensAt && now <= closesAt;
}

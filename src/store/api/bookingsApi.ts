import {
  Booking,
  BookingAvailability,
  BookingHistoryEntry,
  BookingReview,
  BookingReviewRequest,
  BookingSessionJoinResponse,
  CreateBookingRequest,
  GetBookingsParams,
  GetBookingsResponse,
} from "@/types/bookings.types";
import { BASE_PATHS } from "@/utilities";
import { removeEmptyParams } from "@/utilities/helpers";

import { baseSlice } from "./apiSlice";

/** Spec types times as LocalTime objects; accept either that or "HH:MM:SS". */
function normalizeTime(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    const [h = 0, m = 0, sec = 0] = value as number[];
    return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
  }
  if (value && typeof value === "object") {
    const t = value as { hour?: number; minute?: number; second?: number };
    return [t.hour ?? 0, t.minute ?? 0, t.second ?? 0]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  }
  return "00:00:00";
}

function normalizeDate(value: unknown): string {
  if (Array.isArray(value)) {
    const [y, m = 1, d = 1] = value as number[];
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  return typeof value === "string" ? value.slice(0, 10) : "";
}

function normalizeBooking(raw: Booking): Booking {
  return {
    ...raw,
    eventDate: normalizeDate(raw.eventDate),
    startTime: normalizeTime(raw.startTime),
    endTime: normalizeTime(raw.endTime),
  };
}

/** Accepts a bare array or a paged/wrapped list. */
function normalizeBookingList(response: unknown): Booking[] {
  const list = Array.isArray(response)
    ? response
    : ((response as Record<string, unknown> | null)?.content ??
      (response as Record<string, unknown> | null)?.data ??
      (response as Record<string, unknown> | null)?.items);
  return Array.isArray(list) ? (list as Booking[]).map(normalizeBooking) : [];
}

export const bookingsApi = baseSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getBookings: builder.query<GetBookingsResponse, GetBookingsParams>({
      query: (params) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}`,
        method: "GET",
        params: removeEmptyParams(params),
      }),
      transformResponse: normalizeBookingList,
      providesTags: ["Bookings"],
    }),
    createBooking: builder.mutation<Booking, CreateBookingRequest>({
      query: (booking) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}`,
        method: "POST",
        body: booking,
      }),
      invalidatesTags: ["Bookings"],
    }),
    getBookingDetails: builder.query<Booking, string>({
      query: (id) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/${id}`,
        method: "GET",
      }),
      transformResponse: normalizeBooking,
      providesTags: (_result, _error, id) => [{ type: "Bookings", id }],
    }),

    deleteBooking: builder.mutation<void, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/${id}`,
        method: "DELETE",
        body: { reason },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Bookings", id },
        "Bookings",
      ],
    }),

    getBookingAvailability: builder.query<
      BookingAvailability,
      { djId: string; date: string }
    >({
      query: ({ djId, date }) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/djs/${djId}/availability`,
        method: "GET",
        params: removeEmptyParams({ date }),
      }),
    }),

    /** Day-by-day availability; the API caps the range at 31 days. */
    getBookingAvailabilityRange: builder.query<
      BookingAvailability[],
      { djId: string; startDate: string; endDate: string }
    >({
      query: ({ djId, startDate, endDate }) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/djs/${djId}/availability/range`,
        method: "GET",
        params: removeEmptyParams({ startDate, endDate }),
      }),
    }),

    /** End user accepts the DJ's quote (awaiting_end_user_confirmation -> confirmed). */
    acceptBookingQuote: builder.mutation<Booking, string>({
      query: (id) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/${id}/accept`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Bookings", id },
        "Bookings",
      ],
    }),

    /** End user rejects the DJ's quote. */
    declineBookingQuote: builder.mutation<Booking, string>({
      query: (id) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/${id}/decline`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Bookings", id },
        "Bookings",
      ],
    }),

    getBookingHistory: builder.query<BookingHistoryEntry[], string>({
      query: (id) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/${id}/history`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Bookings", id }],
    }),

    /** 404 when the booking has no review yet. */
    getBookingReview: builder.query<BookingReview, string>({
      query: (id) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/${id}/review`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "BookingReview", id }],
    }),

    /** Completed bookings only; one review per booking (409 on a second POST). */
    createBookingReview: builder.mutation<BookingReview, BookingReviewRequest>({
      query: ({ bookingId, ...body }) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/${bookingId}/review`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "BookingReview", id: bookingId },
        "BookingReview",
      ],
    }),

    updateBookingReview: builder.mutation<BookingReview, BookingReviewRequest>({
      query: ({ bookingId, ...body }) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/${bookingId}/review`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { bookingId }) => [
        { type: "BookingReview", id: bookingId },
        "BookingReview",
      ],
    }),

    getDjBookingReviews: builder.query<BookingReview[], string>({
      query: (djId) => ({
        url: `${BASE_PATHS.BOOKINGS_SERVICE}/djs/${djId}/reviews`,
        method: "GET",
      }),
      providesTags: ["BookingReview"],
    }),

    /** Fresh LiveKit token; call right before connecting, never reuse. */
    joinBookingSession: builder.mutation<BookingSessionJoinResponse, string>({
      query: (bookingId) => ({
        url: `${BASE_PATHS.SESSIONS_SERVICE}/${bookingId}/join`,
        method: "POST",
      }),
    }),

    /** DJ only: closes the room for both sides and blocks rejoining. */
    endBookingSession: builder.mutation<void, string>({
      query: (bookingId) => ({
        url: `${BASE_PATHS.SESSIONS_SERVICE}/${bookingId}/end`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Bookings", id },
        "Bookings",
      ],
    }),
  }),
});

export const {
  useGetBookingsQuery,
  useCreateBookingMutation,
  useGetBookingDetailsQuery,
  useDeleteBookingMutation,
  useGetBookingAvailabilityQuery,
  useGetBookingAvailabilityRangeQuery,
  useAcceptBookingQuoteMutation,
  useDeclineBookingQuoteMutation,
  useGetBookingHistoryQuery,
  useGetBookingReviewQuery,
  useCreateBookingReviewMutation,
  useUpdateBookingReviewMutation,
  useGetDjBookingReviewsQuery,
  useJoinBookingSessionMutation,
  useEndBookingSessionMutation,
} = bookingsApi;

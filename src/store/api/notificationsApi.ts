import type {
  AppNotification,
  GetNotificationsParams,
  NotificationPreferences,
  RegisterDeviceRequest,
} from "@/types/notifications.types";
import { BASE_PATHS } from "@/utilities";

import { baseSlice } from "./apiSlice";

const BASE = BASE_PATHS.NOTIFICATION_SERVICE;

/** Feed has no count endpoint; this is the unread badge cap. */
export const UNREAD_BADGE_LIMIT = 200;

function normalizeFeed(response: unknown): AppNotification[] {
  const list = Array.isArray(response)
    ? response
    : ((response as Record<string, unknown> | null)?.items ??
      (response as Record<string, unknown> | null)?.data);
  return Array.isArray(list)
    ? (list as AppNotification[]).map((n) => ({ ...n, data: n.data ?? {} }))
    : [];
}

export const notificationsApi = baseSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getNotifications: builder.query<AppNotification[], GetNotificationsParams>({
      query: ({ unreadOnly = false, limit = 50 } = {}) => ({
        url: BASE,
        method: "GET",

        params: { unread_only: unreadOnly, limit },
      }),
      transformResponse: normalizeFeed,
      providesTags: ["Notifications"],
    }),

    markNotificationRead: builder.mutation<void, string>({
      query: (id) => ({ url: `${BASE}/${id}/read`, method: "POST" }),
      invalidatesTags: ["Notifications"],
    }),

    markAllNotificationsRead: builder.mutation<void, void>({
      query: () => ({ url: `${BASE}/read-all`, method: "POST" }),
      invalidatesTags: ["Notifications"],
    }),

    getNotificationPreferences: builder.query<NotificationPreferences, void>({
      query: () => ({ url: `${BASE}/preferences`, method: "GET" }),
      providesTags: ["NotificationPreferences"],
    }),

    updateNotificationPreferences: builder.mutation<
      NotificationPreferences,
      NotificationPreferences
    >({
      query: (body) => ({ url: `${BASE}/preferences`, method: "PUT", body }),
      invalidatesTags: ["NotificationPreferences"],
    }),

    registerNotificationDevice: builder.mutation<void, RegisterDeviceRequest>({
      query: (body) => ({ url: `${BASE}/devices`, method: "POST", body }),
    }),

    /** Call on logout before clearing the access token. */
    unregisterNotificationDevice: builder.mutation<void, string>({
      query: (token) => ({
        url: `${BASE}/devices/${encodeURIComponent(token)}`,
        method: "DELETE",
      }),
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
  useRegisterNotificationDeviceMutation,
  useUnregisterNotificationDeviceMutation,
} = notificationsApi;

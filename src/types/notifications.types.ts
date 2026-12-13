export type NotificationCategory =
  | "transactional"
  | "account"
  | "live"
  | "social"
  | "security";

/** Push `data` values are strings on FCM; keep this loose and parse defensively. */
export interface NotificationData {
  category?: NotificationCategory | string;
  booking_id?: string;
  stream_id?: string;
  payout_id?: string;
  transaction_id?: string;
  follower_id?: string;
  type?: string;
  [key: string]: unknown;
}

export interface AppNotification {
  id: string;
  /** e.g. `booking.confirmed`, `stream.started`. */
  type: string;
  title: string;
  body: string;
  data: NotificationData;
  is_read: boolean;
}

export interface GetNotificationsParams {
  unreadOnly?: boolean;
  /** Max 200. */
  limit?: number;
}

export type PreferenceCategory =
  | "transactional"
  | "account"
  | "live"
  | "social";
export type PreferenceChannel = "in_app" | "push" | "email";

/** A missing switch means on. `PUT` replaces the whole object. */
export interface NotificationPreferences {
  in_app?: boolean;
  push?: boolean;
  email?: boolean;
  category_channels?: Partial<
    Record<PreferenceCategory, Partial<Record<PreferenceChannel, boolean>>>
  >;
}

export interface RegisterDeviceRequest {
  token: string;
  platform: "ios" | "android" | "web";
}

# Web → Mobile Parity: Changes to Implement

Source: web commits `625ee2a`, `645c27d`, `d26c8db` (Oct 10 – Nov 4, 2026).
Backend details: [booking-payment-flow.txt](booking-payment-flow.txt), [bug-tracker.md](bug-tracker.md).

---

## 1. Auth

### 1.1 Sign-up (U-03, U-09)
- Replace **Display Name** with **First Name** + **Last Name**.
  - Required, trimmed, 2–80 chars, regex `^[\p{L}][\p{L}'\- ]*$` (letters, spaces, hyphens, apostrophes).
- Password min length **6 → 8**.
- Add **"I agree to Terms & Conditions and Privacy Policy"** checkbox (required), links to Terms screen.
- Remove back button; show new logo.
- Request body `POST /auth/register`:
  ```json
  {
    "email": "...", "password": "...",
    "display_name": "First Last",
    "first_name": "First", "last_name": "Last",
    "terms_version": "2026-09-19",
    "role": "end_user"
  }
  ```
- **Register no longer returns tokens.** Response: `{ status: "verification_required", message, email }`. Go to OTP step.

### 1.2 Email OTP verification (U-06) — new screen
- 6-digit code input (one box per digit, paste support, auto-submit when full, iOS/Android one-time-code autofill).
- `POST /auth/verify-email` `{ email, code }`.
  - If response has `access_token` + `refresh_token` + `user` → use them.
  - Else → call `POST /auth/login` with password kept **in memory only**, then clear it.
- Resend: `POST /auth/resend-verification` `{ email }`, **60s cooldown** ("Resend in Ns"); cooldown starts immediately after sign-up.
- Back action returns to the form and clears the in-memory password.
- After verify → navigate to **Onboarding**.

### 1.3 Login
- Remove back button; new logo.
- If login fails because email is unverified (error code/message matches `verif` / "not verified" / "verify your") → show the same OTP step, then sign in.
- After login: if `user.onboarding_completed === false` → Onboarding, else Home.

### 1.4 Logout (U-05)
- New `POST /auth/logout` (revokes refresh token). Call it, then clear tokens/state regardless of result.

---

## 2. Onboarding (U-12) — new flow
Route guarded (auth required). 3 steps with step dots:
1. **Genres** — `GET /users/genres` (catalogue), prefill from `GET` genre preferences. Min 1 genre. Save via existing update-genre-preferences (`{ genre_slugs: [...] }`).
2. **Profile** — avatar upload (multipart, field `file`, images only), bio (max 2000), location (optional). Save via `PUT /users/me`.
3. **Done** — "Your feed is tuned to N genres".
- **Finish and Skip** both call `POST /users/me/onboarding/complete` → go Home.
- If user already `onboarding_completed` → redirect Home.

---

## 3. Navigation / Branding
- **Profile avatar dropdown** (U-05): View profile, Edit profile, Settings (preferences), Logout.
- **New logo** component everywhere (`public/spinlive-mark.svg`) (U-04).
- **Terms & Conditions screen** (public): sections with anchors (incl. `#privacy`), support email `support@spinlivepro.com`.
- Profile screen: new **"My DJs"** entry → My DJs screen.

---

## 4. Profile
### 4.1 Edit profile (U-08)
- Remove **username**. Add **First name**, **Last name** (max 80, optional) and **Date of birth** (`YYYY-MM-DD`, must be in the past; `null` clears).
- `PUT /users/me` accepts `first_name`, `last_name`, `date_of_birth`.

### 4.2 User model — new fields
`first_name`, `last_name`, `date_of_birth`, `is_public`, `onboarding_completed`, `terms_version`, `terms_accepted_at`.

### 4.3 My DJs screen — new
- Tabs: **Following** (`GET /users/me/follows`) and **Favourites** (`GET /users/me/favorites`).

### 4.4 Payment & billing screen — new (`/profile/payment`)
- Saved cards: `POST /payments/payment-methods/setup-session` → `{ setupIntentClientSecret, customerSessionClientSecret, ... }` → Stripe PaymentSheet (setup mode) to add/remove cards.
- Transactions list: `GET /payments/transactions`.
- Subscription: `GET /payments/subscriptions/current`; "Manage billing" → `POST /payments/subscriptions/portal-session` → open returned `url`.
- Checkout: `POST /payments/subscriptions/checkout-session` `{ plan }` → open `url`.

---

## 5. Discovery / DJ Profile
### 5.1 Home — Recommended for You (U-11)
- `GET /users/djs/recommended?limit=4` → `MatchedDj[]` (`User` + `match_score`, `shared_genres`).
- Show only DJs with `shared_genres.length > 0`. Hide section if empty. "Edit Genres" link → preferences.
- Refetch after genre preferences change.

### 5.2 DJ profile
- **Relationship**: `GET /users/djs/{id}/relationship` → `{ is_following, is_favorite, shared_genres }`. Use it for button state.
- **Favourite** toggle (♥/♡): `POST` / `DELETE /users/djs/{id}/favorite`.
- Follow/unfollow now return `{ status, dj_id }`.
- **Availability this week**: `GET /bookings/djs/{id}/availability/range?startDate&endDate` (max 31 days) — show next 7 days' free windows.
- **One review per DJ** (U-16): if the current user already reviewed (`reviewer_id === me.id`), button becomes **"Edit your review"**, prefilled; submit via `PUT /users/djs/{id}/reviews/me`. `POST` returns 409 on duplicate → fall back to PUT.
- Reviewer name (U-15): `@username` → `reviewer_display_name` → `@user-<first 8 of id>`; show reviewer ID under name. Review `id` can be number or string.
- **Event reviews** section: `GET /bookings/djs/{djId}/reviews`.
- Tip button on DJ profile → message "Tips can be sent while this DJ is streaming live."

---

## 6. Live stream
- **Follow** button wired (uses relationship endpoint, shows "Following").
- **Tip** (replaces "coming soon"):
  - Disabled when stream ended → "Tips are only available while the stream is live."
  - Presets $2 / $5 / $10 / $20 (default $5); custom amount $1–$1,000; USD.
  - `POST /payments/tips` with header `Idempotency-Key: <new UUID per attempt>`, body `{ streamId, amountMinor, currency }`.
  - If `status === "succeeded"` → done; else confirm `clientSecret` with Stripe PaymentSheet (handles 3DS).
  - Success toast.

---

## 7. Bookings — pay-to-confirm (see booking-payment-flow.txt)
### 7.1 New status `awaiting_payment`
- Label: fan **"Payment due"**. Add to every status map/filter.
- Accepting a quote now → `awaiting_payment` (not `confirmed`).

### 7.2 Bookings list
- Each card tappable → booking detail.
- Badge: `awaiting_payment` → "Payment due · tap to pay"; `awaiting_end_user_confirmation` → "Quote received · tap to review".

### 7.3 Booking detail screen — new
- `awaiting_end_user_confirmation`: **Accept quote** (`POST /bookings/{id}/accept`) / **Decline** (`POST /bookings/{id}/decline`).
- `awaiting_payment`: **Pay now** card showing `finalAmount` + currency (major units).
  1. `POST /payments/bookings/{id}/pay` (optional `{ paymentMethodId, savePaymentMethod }`) → `clientSecret`. Safe to retry; returns same intent.
  2. Confirm with Stripe PaymentSheet.
  3. Do **not** treat Stripe success as confirmed. Show "Payment received, confirming…" and poll `GET /bookings/{id}` every **2s** until `confirmed`; stop after **60s** with "taking longer than usual".
  4. On decline, show error; user can retry.
- Optional payment state: `GET /payments/bookings/{id}` (404 = not started).
- **Cancel** with required reason: `DELETE /bookings/{id}` `{ reason }`. Show cancellation reason when present.
- **Status history**: `GET /bookings/{id}/history`.
- `completed`: **Event review** card — `GET/POST/PUT /bookings/{id}/review` (`{ rating 1–5, comment? }`), one per booking, editable; 404 = no review yet.

---

## 8. Payments setup (mobile)
- Add `@stripe/stripe-react-native`; publishable key via env. Disable payment UI when key is empty.
- Payments base path: `/payments`.
- Amounts: payments in **minor units**, bookings in **major units**.
- Transaction model: `type` = `tip | booking | refund`, `status` = `requires_payment_method | processing | succeeded | failed | canceled`, new `bookingId` (null for tips).

---

## 9. Shared helpers / fixes
- **Error parsing**: support `{ message }`, `{ detail: string }`, `{ detail: { message } }`, `{ detail: [{ msg }] }`.
- `TERMS_VERSION = "2026-09-19"` constant (bump with Terms page).
- Removed local onboarding storage; rely on server `onboarding_completed`.
- Cache invalidation: genre prefs change → refetch recommended DJs; follow/favourite → refetch relationship + My DJs lists.

---

## 10. New / changed endpoints (quick reference)
| Method | Path | Use |
|---|---|---|
| POST | `/auth/verify-email` | OTP verify |
| POST | `/auth/resend-verification` | Resend OTP |
| POST | `/auth/logout` | Logout |
| GET | `/users/genres` | Genre catalogue |
| POST | `/users/me/terms` `{version}` | Accept T&C |
| POST | `/users/me/onboarding/complete` | Finish onboarding |
| GET | `/users/djs/recommended` | Recommended DJs |
| GET | `/users/djs/{id}/relationship` | Follow/fav state |
| POST/DELETE | `/users/djs/{id}/favorite` | Favourite |
| GET | `/users/me/favorites`, `/users/me/follows` | My DJs |
| PUT | `/users/djs/{id}/reviews/me` | Edit own DJ review |
| GET | `/bookings/djs/{id}/availability/range` | Availability range |
| POST | `/bookings/{id}/accept`, `/bookings/{id}/decline` | Quote response |
| GET | `/bookings/{id}/history` | Status history |
| GET/POST/PUT | `/bookings/{id}/review` | Event review |
| GET | `/bookings/djs/{djId}/reviews` | DJ event reviews |
| POST | `/payments/bookings/{id}/pay` | Pay booking |
| GET | `/payments/bookings/{id}` | Booking payment |
| POST | `/payments/tips` | Tip |
| POST | `/payments/payment-methods/setup-session` | Saved cards |
| GET | `/payments/transactions` | Transactions |
| GET | `/payments/subscriptions/current` | Subscription |
| POST | `/payments/subscriptions/checkout-session`, `/portal-session` | Billing |

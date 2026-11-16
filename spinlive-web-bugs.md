# SpinLive — Bugs to Resolve (14 Nov 2026)

| ID | Severity | Status | Env | Title |
|---|---|---|---|---|
| BUG-058 | High | Re-opened | DJ | Users don't receive OTP after sign-up on DJ platform |
| BUG-059 | High | Re-opened | DJ | Users are unable to resend OTP |
| BUG-060 | High | To be fixed | Web - User | Users are not able to view bookings after it has been created |
| BUG-061 | High | To be fixed | DJ | DJ logs in with a credential but the details of a different DJ shows up |
| BUG-062 | Low | To be fixed | Web - User | Some features under the Account & Settings page do not return to the settings page instead they return to the discover page |
| BUG-015 | High | Re-opened | Web - User & DJ | DJ availability calendar does not save, and users can book DJs on their off days |
| BUG-019 | High | Re-opened | Web - User & DJ | DJ hourly rate accepts letter "e" and saves but doesnot reflect of user page |
| BUG-031 | Low | Re-opened | Web - User | Internal/developer text shown to users |
| BUG-032 | Medium | Re-opened | Web - User | Reviews exist for DJs with zero bookings - review not gated by a completed booking |
| BUG-039 | Medium | Re-opened | Web - User & DJ | Following a DJ does not increase the DJ's Followers count |
| BUG-043 | Medium | Re-opened | Web - User | DJ profile shows LIVE when no stream exists; Watch live and Tip DJ open an empty page |

# New bugs

## BUG-058 — Users don't receive OTP after sign-up on DJ platform

**Module:** DJ Signup · **Severity:** High · **Status:** Re-opened · **Env:** DJ · **Reported by:** Ahmad

**Steps to reproduce:**

1. Navigate to DJ sign-up page. 2. Enter required registration detals. 3. Check email for welcome email from Spin Live. 4. Notice there is no OTP to complete the registration flow.

**Test data:**

DJ: hojig84424@fulldiets.com

**Actual:**

Users dont get the OTP required to complete the onboarding process

**Expected:**

Users should receive an OTP which is required in the next page after the registration page.

**Evidence:** https://jam.dev/c/57177b46-b1d5-4b81-a6bc-32c3f7bb1d64

---

## BUG-059 — Users are unable to resend OTP

**Module:** DJ Signup · **Severity:** High · **Status:** Re-opened · **Env:** DJ · **Reported by:** Ahmad

**Steps to reproduce:**

1. Navigate to DJ sign-up page. 2. Enter required registration details. 3. On the OTP page, click on the resend link

**Test data:**

DJ: hojig84424@fulldiets.com

**Actual:**

Users get a Not Found error/response on the page

**Expected:**

A new OTP should be sent to the user's account

**Evidence:** https://jam.dev/c/bf175741-32d8-43c4-8070-aafb0e850bec

---

## BUG-060 — Users are not able to view bookings after it has been created

**Module:** Bookings · **Severity:** High · **Status:** To be fixed · **Env:** Web - User · **Reported by:** Ahmad

**Steps to reproduce:**

1. Navigate to customer booking page. 2. Book a DJ 3. Check Upcoming/Pending bookings

**Test data:**

Customer: BarneyStinson@yopmail.com (spinlive-web.vercel.app)

**Actual:**

Users don't see any any bookings under the Pending and Upcoming sections

**Expected:**

Users should see listed bookings under the Pending (when the DJ has not accepted the booking) and under Upcoming (when the DJ has accepted the booking)

---

## BUG-061 — DJ logs in with a credential but the details of a different DJ shows up

**Module:** Login · **Severity:** High · **Status:** To be fixed · **Env:** DJ · **Reported by:** Jade

**Test data:**

DJ: BarneyStinson_dj@yopmail.com (spinlive-dj.vercel.app)

**Actual:**

When I log in as DJ Steel, the DJ that shows up is Barney Stinson.

**Expected:**

the credential of the DJ should show the details of DJ.

**Evidence:** https://jam.dev/c/0289f45f-5eb0-48b4-9f91-de7bdb1ca579

---

## BUG-062 — Some features under the Account & Settings page do not return to the settings page instead they return to the discover page

**Module:** General UI · **Severity:** Low · **Status:** To be fixed · **Env:** Web - User · **Reported by:** Jade

**Steps to reproduce:**

1. navigate to Customer profile. 2. Go to Bookings and Event History. 3. Click on the Back arrow

**Test data:**

DJ: BarneyStinson_dj@yopmail.com (spinlive-dj.vercel.app)

**Actual:**

When I click on the Bookings and Event History and then click on the back arrow at the top left, it redirects to the discover page unlike other features in the settings page.

**Expected:**

All features under the Settings page should lead back to the settings page.

**Evidence:** https://jam.dev/c/7d280146-0657-42be-aa61-5c65d8e897c7

---


# Re-opened

## BUG-015 — DJ availability calendar does not save, and users can book DJs on their off days

**Module:** Booking & Scheduling · **Severity:** High · **Status:** Re-opened · **Env:** Web - User & DJ

**Steps to reproduce:**

Pre-condition: DJ is logged in to the DJ console. A user is logged in to the user app.
1. DJ: open the availability calendar and mark days as unavailable.
2. DJ: save, then refresh the page.
3. User: open the same DJ profile and start a booking on one of the off days.

**Test data:**

Customer: BarneyStinson@yopmail.com (spinlive-web.vercel.app)
DJ: BarneyStinson_dj@yopmail.com (spinlive-dj.vercel.app)

**Actual:**

Availability changes are not saved/synced. Users can still book the DJ on days marked off. Root cause seen: recurring availability shows "saved" but every day reverts to "Not available", and GET /bookings/djs/{id}/availability/range returns 00:00-23:59 for every day, including days set as off. One-off blocks DO work (blockedSlots returned). End-to-end on 9 Nov: DJ Stinson set Sat/Sun off; Barney still got 20 slots on Sun 15 Nov and the request reached the DJ.

**Expected:**

Availability persists after refresh, and off days cannot be selected in the user booking flow (Tickets 4.1, 4.2).

**Evidence:** https://jam.dev/c/6f13d838-46a1-428d-96d2-cfc8c43640b8

https://jam.dev/c/afeace40-fb10-4404-927d-1947307552af

---

## BUG-019 — DJ hourly rate accepts letter "e" and saves but doesnot reflect of user page

**Module:** DJ Profile / Rates · **Severity:** High · **Status:** Re-opened · **Env:** Web - User & DJ

**Steps to reproduce:**

Pre-condition: A DJ (DJ Tee)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            has saved a huge hourly rate in the DJ console.
1. DJ console > Profile: enter -50 in Hourly Rate and Save; reopen.
2. Enter letter "e" and Save; reopen.

**Test data:**

Customer: BarneyStinson@yopmail.com (spinlive-web.vercel.app)
DJ: BarneyStinson_dj@yopmail.com (spinlive-dj.vercel.app)

**Actual:**

letter "e" show "Saved" and persist. On the user page, it shows a figure.

**Expected:**

DJ console enforces a sensible max rate; user app formats rates as currency (e.g. $1,500).

**Evidence:** https://jam.dev/c/ac2a2d69-7ba2-43fe-a89c-34c5f219d75b

---

## BUG-031 — Internal/developer text shown to users

**Module:** General UI · **Severity:** Low · **Status:** Re-opened · **Env:** Web - User

**Steps to reproduce:**

Pre-condition: User is logged in as BarneyStinson@yopmail.com.
1. Open Preferences (discovery note).
2. Open a booking detail (timeline).
3. Open a DJ profile review.

**Test data:**

Customer: BarneyStinson@yopmail.com (spinlive-web.vercel.app)

**Actual:**

Preferences: "Discovery switches are saved on this device until the backend exposes them". Booking timeline: "by end_user". Review: reviewer subtitle is the raw UUID "ID ff575531-4054-...".

**Expected:**

User-facing copy only.

**Evidence:** https://jam.dev/c/3677b680-b4f6-493e-b4b7-9086a4beeb1c

**Dev comments:** This feature cannot be tested at this time because the booking feature is not working. We need a booking in order to view the feature but at this time the booking is not working.

---

## BUG-032 — Reviews exist for DJs with zero bookings - review not gated by a completed booking

**Module:** DJ Profile - Reviews · **Severity:** Medium · **Status:** Re-opened · **Env:** Web - User

**Steps to reproduce:**

Pre-condition: User is logged in as BarneyStinson@yopmail.com.
1. Open tolaniverse's profile.
2. Compare Bookings with reviews.

**Test data:**

Customer: BarneyStinson@yopmail.com (spinlive-web.vercel.app)

**Actual:**

Confirmed on 9 Nov: Barney (no bookings with DJ Bug) posted a 4-star review; "Your review was posted"; DJ Bug rating went 0.0 -> 4.0. tolaniverse also shows 1 review with 0 bookings.

**Expected:**

Only users with a completed booking/session can review (Terms section 4).

**Evidence:** https://jam.dev/c/09215ac3-5dca-4917-9a06-b648a03372f7

---

## BUG-039 — Following a DJ does not increase the DJ's Followers count

**Module:** DJ Profile · **Severity:** Medium · **Status:** Re-opened · **Env:** Web - User & DJ

**Steps to reproduce:**

Pre-condition: User is logged in as BarneyStinson@yopmail.com.
1. Open DJ Bug.
2. Click Follow.
3. Click Refresh.

**Test data:**

Customer: BarneyStinson@yopmail.com (spinlive-web.vercel.app)
DJ: BarneyStinson_dj@yopmail.com (spinlive-dj.vercel.app)

**Actual:**

Button shows "Following" and the user's Profile shows "Following 1 DJs", but DJ Bug still shows 0 Followers.

**Expected:**

Followers count goes from 0 to 1.

**Evidence:** https://jam.dev/c/e1d48f11-1858-4a88-9124-ae92cc44f415

---

## BUG-043 — DJ profile shows LIVE when no stream exists; Watch live and Tip DJ open an empty page

**Module:** DJ Profile / Live Streams · **Severity:** Medium · **Status:** Re-opened · **Env:** Web - User

**Steps to reproduce:**

Pre-condition: User is logged in as BarneyStinson@yopmail.com.
1. Open DJ Bug's profile.
2. Click "Watch live".
3. Go back and click "Tip DJ".

**Test data:**

Customer: BarneyStinson@yopmail.com (spinlive-web.vercel.app)

**Actual:**

LIVE badge and "Currently streaming live" shown while Live Now lists none. Both buttons open /live with "No streams available", so users cannot tip from a profile. Reproduced 9 Nov: DJ Stinson's stream ended on its own after ~2m15s with no encoder input; /streams showed none live, but his profile kept the LIVE badge.

**Expected:**

LIVE only when streaming; Watch live opens the stream; Tip DJ opens a tip dialog.

**Evidence:** https://jam.dev/c/e7aeaa06-833f-4733-af35-2585156c9cbb

---
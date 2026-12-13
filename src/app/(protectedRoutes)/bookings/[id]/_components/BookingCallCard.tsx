"use client";

import "@livekit/components-styles";

import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import { useEffect, useState } from "react";

import {
  useEndBookingSessionMutation,
  useJoinBookingSessionMutation,
} from "@/store/api";
import type { Booking } from "@/types/bookings.types";
import {
  bookingCallWindow,
  bookingCanJoinCall,
} from "@/utilities/booking-helpers";

const WINDOW_TICK_MS = 30_000;

function joinErrorMessage(e: unknown): string {
  const status = (e as { status?: number } | null)?.status;
  if (status === 403) return "Not available yet, or not your booking.";
  if (status === 409) return "This session has ended.";
  return "Couldn't start the call, try again.";
}

function formatOpensAt(d: Date): string {
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface BookingCallCardProps {
  booking: Booking;
  isDj: boolean;
}

export function BookingCallCard({ booking, isDj }: BookingCallCardProps) {
  const [now, setNow] = useState(() => new Date());
  const [conn, setConn] = useState<{ url: string; token: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);

  const [joinSession, { isLoading: joining }] = useJoinBookingSessionMutation();
  const [endSession, { isLoading: ending }] = useEndBookingSessionMutation();

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), WINDOW_TICK_MS);
    return () => clearInterval(t);
  }, []);

  const canJoin = bookingCanJoinCall(booking, now) && !ended;
  const { opensAt, closesAt } = bookingCallWindow(booking);

  /** Always fetch a fresh token: it expires 30s after issue. */
  const join = async () => {
    setError(null);
    try {
      const res = await joinSession(booking.id).unwrap();
      setConn({ url: res.url, token: res.token });
    } catch (e) {
      const msg = joinErrorMessage(e);
      if ((e as { status?: number } | null)?.status === 409) setEnded(true);
      setError(msg);
    }
  };

  const end = async () => {
    if (
      !window.confirm("End the session for both of you? No one can rejoin.")
    ) {
      return;
    }
    try {
      await endSession(booking.id).unwrap();
      setConn(null);
      setEnded(true);
    } catch {
      setError("Couldn't end the session, try again.");
    }
  };

  if (conn) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-black">
        <LiveKitRoom
          serverUrl={conn.url}
          token={conn.token}
          video
          audio
          connect
          data-lk-theme="default"
          className="flex-1"
          onDisconnected={() => setConn(null)}
        >
          <VideoConference />
        </LiveKitRoom>
        {isDj ? (
          <div className="flex justify-center bg-[#0d1117] p-3">
            <button
              type="button"
              disabled={ending}
              onClick={end}
              className="rounded-xl bg-[#dc2626] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#b91c1c] disabled:opacity-50"
            >
              {ending ? "Ending…" : "End session"}
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  let hint: string;
  if (ended) hint = "This session has ended.";
  else if (now < opensAt) hint = `Opens ${formatOpensAt(opensAt)}.`;
  else if (now > closesAt) hint = "The join window has closed.";
  else hint = "Joining from another device will disconnect this one.";

  return (
    <section className="rounded-2xl border border-[#8b5cf6]/40 bg-[#8b5cf6]/10 p-5">
      <h2 className="text-lg font-bold text-white">Video call</h2>
      <p className="mt-1 text-sm text-[#c7d0ff]">{hint}</p>
      <button
        type="button"
        disabled={!canJoin || joining}
        onClick={join}
        className="mt-4 rounded-xl bg-[#8b5cf6] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#7c3aed] disabled:opacity-50"
      >
        {joining ? "Joining…" : "Join call"}
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-[#fca5a5]">
          {error}
        </p>
      ) : null}
    </section>
  );
}

"use client";

import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";

import { useGetUserQuery } from "@/store/api";
import { SUPPORT_EMAIL } from "@/utilities/constants";

function StatusRow({
  title,
  description,
  done,
  withDivider,
}: {
  title: string;
  description: string;
  done: boolean;
  withDivider?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 py-4 ${
        withDivider ? "border-t border-[#1e2536]" : ""
      }`}
    >
      {done ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
      ) : (
        <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#4b5563]" />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-white">{title}</p>
        <p className="mt-0.5 text-sm text-[#8b95b0]">{description}</p>
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
          done
            ? "bg-emerald-500/15 text-emerald-300"
            : "bg-[#1a2234] text-[#9ca3af]"
        }`}
      >
        {done ? "Verified" : "Not verified"}
      </span>
    </div>
  );
}

export default function VerificationPage() {
  const { data: user, isLoading, isError, refetch } = useGetUserQuery();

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
        <h1 className="text-xl font-bold text-white">
          Verification &amp; trust
        </h1>
      </div>

      {isLoading && !user ? (
        <p className="text-sm text-[#9ca3af]">Loading verification status…</p>
      ) : isError || !user ? (
        <div className="rounded-2xl border border-[#1e2536] bg-[#0d1117] p-6 text-center">
          <p className="font-semibold text-white">
            Could not load verification status
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-[#8b5cf6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7c4ddb]"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#1e2536] bg-[#0d1117] px-4">
            <StatusRow title="Email address" description={user.email} done />
            <StatusRow
              title="Terms accepted"
              description={
                user.terms_accepted_at
                  ? `Accepted on ${new Date(user.terms_accepted_at).toLocaleDateString()}`
                  : "You agreed to the Terms when you signed up."
              }
              done={Boolean(user.terms_accepted_at || user.terms_version)}
              withDivider
            />
            <StatusRow
              title="Identity"
              description="Identity checks help keep bookings and payments safe."
              done={user.kyc_verified}
              withDivider
            />
          </div>

          <p className="text-sm leading-relaxed text-[#8b95b0]">
            Payments are processed securely by Stripe, and SpinLive never stores
            your full card details. Need help with a booking, a payment or a
            safety concern? Contact{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-medium text-[#a78bfa] hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </div>
      )}
    </div>
  );
}

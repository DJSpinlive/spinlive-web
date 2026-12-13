"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { BellIcon, SearchIconOutline } from "@/components/assets";
import { Logo } from "@/components/ui/logo";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { cn } from "@/lib/utils";
import { UNREAD_BADGE_LIMIT, useGetNotificationsQuery } from "@/store/api";

import { ProfileMenu } from "./ProfileMenu";

const navLinks = [
  { href: "/home", label: "Discover" },
  { href: "/live", label: "Live Now" },
  { href: "/djs", label: "DJs" },
  { href: "/bookings", label: "My Bookings" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");

  usePushNotifications({ listen: true });

  /** No live socket or count endpoint: poll the unread feed for the badge. */
  const { data: unread = [] } = useGetNotificationsQuery(
    { unreadOnly: true, limit: UNREAD_BADGE_LIMIT },
    { pollingInterval: 60_000, refetchOnFocus: true }
  );
  const unreadLabel =
    unread.length >= UNREAD_BADGE_LIMIT
      ? `${UNREAD_BADGE_LIMIT - 1}+`
      : String(unread.length);

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    router.push(`/djs?q=${encodeURIComponent(q)}`);
    setSearch("");
  };

  return (
    <header className="mb-6 flex items-center justify-between gap-4 py-3">
      <div className="flex items-center gap-10">
        <Link href="/home" aria-label="SpinLive home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/home"
                ? pathname === "/home"
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[#1a1f2e] text-white"
                    : "text-[#8b95b0] hover:bg-[#12161f] hover:text-white"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <form
          role="search"
          onSubmit={handleSearch}
          className="hidden h-10 w-[280px] items-center gap-2 rounded-xl border border-[#1e2536] bg-[#0d1117] px-3 lg:flex"
        >
          <SearchIconOutline className="h-4 w-4 text-[#6b7280]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search DJs or genres..."
            aria-label="Search DJs or genres"
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#4b5563]"
          />
        </form>

        <Link
          href="/notifications"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#1e2536] bg-[#0d1117] transition hover:border-[#2d3548]"
          aria-label={
            unread.length
              ? `Notifications, ${unreadLabel} unread`
              : "Notifications"
          }
        >
          <BellIcon className="h-5 w-5 text-[#9ca3af]" />
          {unread.length ? (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#8b5cf6] px-1 text-[10px] font-bold text-white">
              {unreadLabel}
            </span>
          ) : null}
        </Link>

        <ProfileMenu />
      </div>
    </header>
  );
}

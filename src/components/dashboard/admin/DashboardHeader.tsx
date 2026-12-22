"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthContext";
import {
  BellIcon,
  ChevronDownIcon,
  PlusIcon,
  LogOutIcon,
} from "@/components/dashboard/icons/AdminIcons";
import { getNotifications } from "@/lib/notifications";

export function DashboardHeader() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getNotifications()
      .then((res) => {
        if (!cancelled) setUnreadCount(res.unreadCount);
      })
      .catch(() => {
        // Ignore when backend notifications endpoint is offline
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Close the profile dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const displayName =
    (user && "fullName" in user
      ? (user as { fullName?: string }).fullName
      : undefined) || "Event Organizer";
  const displayEmail = user?.email || "Organizer Account";
  const roleLabel =
    user?.role === "SUPER_ADMIN"
      ? "Super Admin"
      : user?.role === "ADMIN"
      ? "Org Admin"
      : "Organizer";
  const userInitials = displayName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative border-b border-[#E8E1D7] bg-[#FFFFFF] px-6 py-4 lg:px-8">
      {/* Greeting on the left; primary action and profile on the right */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-2xl md:text-3xl font-bold tracking-tight text-[#702832]">
              Namaste, Welcome Back!
            </h1>
            {user?.organizationName && (
              <span className="rounded-full border border-[#B69252]/40 bg-[#F8F5EE] px-3 py-0.5 text-xs font-semibold text-[#702832]">
                {user.organizationName}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs md:text-sm text-[#78716C]">
            Here&apos;s what&apos;s happening with your organization today.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/notifications"
            aria-label="Notifications"
            title="Notifications & Reminders"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E1D7] bg-[#FFFFFF] text-[#702832] transition-all hover:border-[#B69252] hover:bg-[#F8F5EE]"
          >
            <BellIcon size={18} />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D3544D] px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          <Link
            href="/admin/events/create"
            className="inline-flex items-center gap-2 rounded-xl bg-[#702832] px-4 py-2.5 text-xs md:text-sm font-semibold text-white shadow-md shadow-[#702832]/20 transition-all hover:bg-[#5C1E26] hover:shadow-lg active:scale-98"
          >
            <PlusIcon size={16} />
            <span>Create Event</span>
          </Link>

          {/* User Profile / Avatar Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setIsProfileOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-xl border border-[#E8E1D7] bg-[#FFFFFF] p-1.5 pr-3 text-left transition-all hover:border-[#B69252] hover:bg-[#F8F5EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B69252]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#702832] text-xs font-bold text-white shadow-xs">
                {userInitials}
              </div>
              <div className="hidden sm:block min-w-0">
                <p className="truncate text-xs font-semibold text-[#292524]">
                  {displayName}
                </p>
                <p className="truncate text-[10px] text-[#78716C]">
                  {roleLabel}
                </p>
              </div>
              <ChevronDownIcon size={14} className="text-[#78716C]" />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E8E1D7] bg-[#FFFFFF] p-2 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="border-b border-[#E8E1D7] px-3 py-2">
                  <p className="text-xs font-bold text-[#292524]">{displayName}</p>
                  <p className="text-[11px] text-[#78716C] truncate">
                    {displayEmail}
                  </p>
                  <span className="mt-1 inline-block rounded-md bg-[#B69252]/15 px-2 py-0.5 text-[10px] font-semibold text-[#702832]">
                    {user?.role === "SUPER_ADMIN"
                      ? "Super Administrator"
                      : "Organization Administrator"}
                  </span>
                </div>

                <div className="py-1">
                  <Link
                    href="/admin/user-management"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#292524] hover:bg-[#F8F5EE] hover:text-[#702832]"
                  >
                    Team & Members
                  </Link>
                </div>

                <div className="border-t border-[#E8E1D7] pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#D3544D] hover:bg-[#D3544D]/10"
                  >
                    <LogOutIcon size={14} />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, KanbanSquare, LayoutDashboard, LogOut, UserRound } from "lucide-react";

import { useAuth } from "@/components/auth/AuthContext";
import { isOrganizationAdmin } from "@/lib/roles";

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition hover:bg-soft-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-soft-white";

/** Header for the staff task workspace (/employee). */
export default function WorkspaceHeader() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  async function handleSignOut() {
    await logout();
    router.replace("/login");
  }

  return (
    <header className="border-b border-white/10 bg-primary text-soft-white">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/employee"
          className="flex min-h-11 items-center gap-2 font-display text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-soft-white"
        >
          <KanbanSquare size={22} aria-hidden="true" className="text-gold-light" />
          Eventra Workspace
        </Link>

        <nav aria-label="Workspace" className="flex flex-wrap items-center gap-1">
          <Link
            href="/employee"
            aria-current={pathname === "/employee" ? "page" : undefined}
            className={`${linkClass} ${pathname === "/employee" ? "bg-soft-white/15" : ""}`}
          >
            <KanbanSquare size={16} aria-hidden="true" />
            My Tasks
          </Link>
          {isOrganizationAdmin(user) && (
            <Link href="/admin" className={linkClass}>
              <LayoutDashboard size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Admin Dashboard</span>
              <span className="sr-only sm:hidden">Admin Dashboard</span>
            </Link>
          )}
          <Link href="/notifications" className={linkClass}>
            <Bell size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Notifications</span>
            <span className="sr-only sm:hidden">Notifications</span>
          </Link>
          <Link href="/profile" className={linkClass}>
            <UserRound size={16} aria-hidden="true" />
            <span className="hidden sm:inline">{user?.fullName ?? "Profile"}</span>
            <span className="sr-only sm:hidden">Profile</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className={`${linkClass} border border-soft-white/40`}
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </nav>
      </div>
    </header>
  );
}

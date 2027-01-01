"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck } from "lucide-react";

import { useAuth } from "@/components/auth/AuthContext";

export default function PlatformHeader() {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleSignOut() {
    await logout();
    router.replace("/login");
  }

  return (
    <header className="border-b border-white/10 bg-primary text-soft-white">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/platform"
          className="flex min-h-11 items-center gap-2 font-display text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-soft-white"
        >
          <ShieldCheck size={22} aria-hidden="true" className="text-gold-light" />
          Eventra Platform
        </Link>

        <div className="flex items-center gap-3">
          {user && (
            <p className="hidden text-right text-sm sm:block">
              <span className="block font-semibold">{user.fullName}</span>
              <span className="block text-xs text-soft-white/70">Super Admin</span>
            </p>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-soft-white/40 px-3 text-sm font-semibold transition hover:bg-soft-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-soft-white"
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}

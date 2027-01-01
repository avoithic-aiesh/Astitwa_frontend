"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/components/auth/AuthContext";
import AuthField from "@/components/auth/AuthField";
import { homePathFor, isEmployee, isOrganizationAdmin, isSuperAdmin } from "@/lib/roles";
import type { User } from "@/lib/types";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

/** Organization admins and platform super admins have their own consoles. */
/** Staff and platform accounts, which each have their own home area. */
function isOrganizerRole(user: Pick<User, "role">): boolean {
  return isOrganizationAdmin(user) || isSuperAdmin(user) || isEmployee(user);
}

function getSafeNextPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

/** Honour ?next= only when it points inside the user's own console. */
function destinationFor(user: Pick<User, "role">, nextPath: string | null): string {
  const home = homePathFor(user);
  return nextPath && nextPath.startsWith(home) ? nextPath : home;
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"));
  const wantsOrganizer = nextPath === "/admin";

  const { user, loading: authLoading, login, logout } = useAuth();

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Redirect authenticated users to the right destination for their role.
  // If a MEMBER explicitly opened Organizer Login (?next=/admin), keep them on
  // the page so they can switch to an organizer/admin account instead of
  // silently bouncing back to "/".
  useEffect(() => {
    if (authLoading || !user) return;

    if (isOrganizerRole(user)) {
      router.replace(destinationFor(user, nextPath));
      return;
    }

    if (!wantsOrganizer) {
      router.replace(nextPath ?? "/");
    }
  }, [user, authLoading, router, nextPath, wantsOrganizer]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");

    const next: Record<string, string> = {};
    if (!EMAIL_RE.test(email)) next.email = "Enter a valid email address.";
    if (!password) next.password = "Enter your password.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      if (isOrganizerRole(loggedInUser)) {
        router.replace(destinationFor(loggedInUser, nextPath));
      } else if (wantsOrganizer) {
        setErrors({
          form:
            "This account has Member access. Please sign in with an Organizer / Admin account to open the Admin Dashboard.",
        });
      } else {
        router.replace(nextPath ?? "/");
      }
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : "Could not log in. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        {wantsOrganizer && (
          <p className="mb-2 inline-block rounded-full border border-gold-light/40 bg-[#4A1424]/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gold-light">
            Organizer &amp; Admin Access
          </p>
        )}
        <h1 className="font-display m-0 text-4xl font-bold text-[#FAF6EE]">
          {wantsOrganizer ? "Organizer Log in" : "Welcome back!"}
        </h1>
        <p className="mt-2 text-sm text-[#DFC8CB]">
          {wantsOrganizer
            ? "Sign in with your organizer account to open the Eventra Admin Dashboard."
            : "Log in to manage your events and registrations."}
        </p>
      </div>

      {!authLoading && user && !isOrganizerRole(user) && wantsOrganizer && (
        <div className="rounded-xl border border-gold-light/40 bg-[#4A1424]/70 p-4 text-xs text-[#FAF6EE]">
          <p className="font-semibold text-gold-light">
            Currently signed in as {user.fullName} ({user.role})
          </p>
          <p className="mt-1 text-[#DFC8CB]">
            Sign out or log in below with an Organizer / Admin account to open the Admin Dashboard.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-3 rounded-lg border border-gold-light/60 px-3 py-1.5 text-xs font-semibold text-gold-light transition hover:bg-white/10"
          >
            Sign out current member
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <AuthField
          label="Email address"
          name="email"
          type="email"
          icon="mail"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email}
        />
        <AuthField
          label="Password"
          name="password"
          type="password"
          icon="lock"
          autoComplete="current-password"
          placeholder="Your password"
          error={errors.password}
        />
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="inline-block py-2 font-semibold text-gold-light hover:underline">
            Forgot password?
          </Link>
        </p>

        {errors.form && (
          <p
            role="alert"
            className="rounded-lg border border-[#8A3A48] bg-[#4A1424]/70 px-4 py-3 text-sm text-[#F8C9C9]"
          >
            {errors.form}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="min-h-12 cursor-pointer rounded-xl bg-gradient-to-b from-[#E6C987] to-[#C19A3C] px-6 text-sm font-bold text-[#2A0A13] shadow-[0_0_26px_rgba(193,154,60,0.3)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="text-center text-sm text-[#DFC8CB]">
        Don’t have an account?{" "}
        <Link
          href="/signup"
          className="font-semibold text-gold-light hover:underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}

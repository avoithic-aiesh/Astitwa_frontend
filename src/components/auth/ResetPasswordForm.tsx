"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

import AuthField from "@/components/auth/AuthField";
import { resetPassword } from "@/lib/auth";

const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

type LinkState = "checking" | "ready" | "missing";

// The emailed link carries the token in the URL fragment (#token=...), which
// the browser never sends to any server.
function readTokenFromHash(): string | null {
  const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

/** Step 2 of a password reset: choose a new password with the emailed link. */
export default function ResetPasswordForm() {
  const tokenRef = useRef<string | null>(null);
  const [linkState, setLinkState] = useState<LinkState>("checking");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = readTokenFromHash();
    tokenRef.current = token;
    // Take the token out of the address bar and browser history.
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
    setLinkState(token ? "ready" : "missing");
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const newPassword = String(data.get("newPassword") ?? "");
    const confirmPassword = String(data.get("confirmPassword") ?? "");

    const next: Record<string, string> = {};
    if (newPassword.length < PASSWORD_MIN || newPassword.length > PASSWORD_MAX) {
      next.newPassword = `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`;
    }
    if (confirmPassword !== newPassword) next.confirmPassword = "The passwords do not match.";
    setErrors(next);
    if (Object.keys(next).length > 0 || !tokenRef.current) return;

    setLoading(true);
    try {
      setDoneMessage(await resetPassword(tokenRef.current, newPassword));
      tokenRef.current = null;
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not reset your password. Try again." });
    } finally {
      setLoading(false);
    }
  }

  const linkClass = "font-semibold text-gold-light hover:underline";

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display m-0 text-4xl font-bold text-[#FAF6EE]">Choose a new password</h1>
        <p className="mt-2 text-sm text-[#DFC8CB]">
          After this, you are signed out everywhere and can log in with the new password.
        </p>
      </div>

      {doneMessage ? (
        <div role="status" className="rounded-xl border border-gold-light/40 bg-[#4A1424]/70 p-4 text-sm text-[#FAF6EE]">
          <p className="font-semibold text-gold-light">Password changed</p>
          <p className="mt-1 text-[#DFC8CB]">{doneMessage}</p>
          <Link
            href="/login"
            className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-gradient-to-b from-[#E6C987] to-[#C19A3C] px-5 text-sm font-bold text-[#2A0A13]"
          >
            Log in
          </Link>
        </div>
      ) : linkState === "missing" ? (
        <div role="alert" className="rounded-xl border border-[#8A3A48] bg-[#4A1424]/70 p-4 text-sm text-[#F8C9C9]">
          <p className="font-semibold">This reset link is incomplete.</p>
          <p className="mt-1">
            Open the link from the email again, or{" "}
            <Link href="/forgot-password" className={linkClass}>
              request a new one
            </Link>
            .
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <AuthField
            label="New password"
            name="newPassword"
            type="password"
            icon="lock"
            autoComplete="new-password"
            placeholder={`At least ${PASSWORD_MIN} characters`}
            error={errors.newPassword}
          />
          <AuthField
            label="Confirm new password"
            name="confirmPassword"
            type="password"
            icon="lock"
            autoComplete="new-password"
            placeholder="Type it again"
            error={errors.confirmPassword}
          />
          {errors.form && (
            <div role="alert" className="rounded-lg border border-[#8A3A48] bg-[#4A1424]/70 px-4 py-3 text-sm text-[#F8C9C9]">
              <p>{errors.form}</p>
              <Link href="/forgot-password" className={`${linkClass} mt-1 inline-block`}>
                Request a new link
              </Link>
            </div>
          )}
          <button
            type="submit"
            disabled={loading || linkState !== "ready"}
            className="min-h-12 cursor-pointer rounded-xl bg-gradient-to-b from-[#E6C987] to-[#C19A3C] px-6 text-sm font-bold text-[#2A0A13] shadow-[0_0_26px_rgba(193,154,60,0.3)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Saving..." : "Save new password"}
          </button>
        </form>
      )}

      <p className="text-center text-sm text-[#DFC8CB]">
        <Link href="/login" className={linkClass}>
          Back to log in
        </Link>
      </p>
    </div>
  );
}

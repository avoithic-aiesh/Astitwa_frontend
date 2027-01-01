"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import AuthField from "@/components/auth/AuthField";
import { requestPasswordReset } from "@/lib/auth";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

/** Step 1 of a password reset: ask for the account's email. */
export default function ForgotPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!EMAIL_RE.test(email)) {
      setError("Enter the email address of your account.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      setSentMessage(await requestPasswordReset(email));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reset link. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display m-0 text-4xl font-bold text-[#FAF6EE]">Forgot your password?</h1>
        <p className="mt-2 text-sm text-[#DFC8CB]">
          Enter your account&apos;s email and we will send you a link to choose a new password.
        </p>
      </div>

      {sentMessage ? (
        <div role="status" className="rounded-xl border border-gold-light/40 bg-[#4A1424]/70 p-4 text-sm text-[#FAF6EE]">
          <p className="font-semibold text-gold-light">Check your email</p>
          <p className="mt-1 text-[#DFC8CB]">{sentMessage}</p>
          <p className="mt-2 text-xs text-[#DFC8CB]">
            Nothing arrived after a few minutes? Check your spam folder, or request another link.
          </p>
          <button
            type="button"
            onClick={() => setSentMessage(null)}
            className="mt-3 min-h-11 rounded-lg border border-gold-light/60 px-4 text-xs font-semibold text-gold-light transition hover:bg-white/10"
          >
            Send another link
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <AuthField
            label="Email address"
            name="email"
            type="email"
            icon="mail"
            autoComplete="email"
            placeholder="you@example.com"
          />
          {error && (
            <p role="alert" className="rounded-lg border border-[#8A3A48] bg-[#4A1424]/70 px-4 py-3 text-sm text-[#F8C9C9]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="min-h-12 cursor-pointer rounded-xl bg-gradient-to-b from-[#E6C987] to-[#C19A3C] px-6 text-sm font-bold text-[#2A0A13] shadow-[0_0_26px_rgba(193,154,60,0.3)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}

      <p className="text-center text-sm text-[#DFC8CB]">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-gold-light hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}

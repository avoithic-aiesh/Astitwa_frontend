"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/Components/auth/AuthContext";
import AuthField from "@/Components/auth/AuthField";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function LoginForm() {
  const router = useRouter();
  const { user, loading: authLoading, login } = useAuth();

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // One login page for every role. As soon as a user is signed in
  // (including someone who is already logged in), send them to the
  // right place for their role.
  useEffect(() => {
    if (authLoading || !user) return;

    const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
    router.replace(isAdmin ? "/admin" : "/");
  }, [user, authLoading, router]);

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
      await login(email, password);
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
        <h1 className="font-display m-0 text-4xl font-bold text-[#FAF6EE]">
          Welcome back!
        </h1>
        <p className="mt-2 text-sm text-[#DFC8CB]">
          Log in to manage your events and registrations.
        </p>
      </div>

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

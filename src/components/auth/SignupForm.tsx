
"use client";
 
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
 
import { useAuth } from "@/Components/auth/AuthContext";
import AuthField from "@/Components/auth/AuthField";
 
const EMAIL_RE = /^\S+@\S+\.\S+$/;
 
export default function SignupForm() {
  const router = useRouter();
  const { user, loading: authLoading, signup, login } = useAuth();
 
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
 
  // Once signed in (right after signup, or if already logged in),
  // send the user to the right place for their role.
  useEffect(() => {
    if (authLoading || !user) return;
 
    const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
    router.replace(isAdmin ? "/admin" : "/");
  }, [user, authLoading, router]);
 
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
 
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    const terms = data.get("terms") === "on";
 
    const next: Record<string, string> = {};
    if (name.length < 2) next.name = "Name must be at least 2 characters.";
    if (!EMAIL_RE.test(email)) next.email = "Enter a valid email address.";
    if (password.length < 8 || password.length > 72) {
      next.password = "Password must be 8 to 72 characters.";
    }
    if (confirm !== password) next.confirm = "Passwords do not match.";
    if (!terms) next.terms = "You need to accept the terms to continue.";
 
    setErrors(next);
    if (Object.keys(next).length > 0) return;
 
    setLoading(true);
    try {
      await signup(name, email, password);
      // Log in automatically after a successful signup.
      await login(email, password);
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : "Could not sign up. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }
 
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display m-0 text-4xl font-bold text-[#FAF6EE]">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-[#DFC8CB]">
          Join Eventra and start discovering events.
        </p>
      </div>
 
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <AuthField
          label="Full name"
          name="name"
          icon="user"
          autoComplete="name"
          placeholder="Your name"
          error={errors.name}
        />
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
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={errors.password}
        />
        <AuthField
          label="Confirm password"
          name="confirm"
          type="password"
          icon="lock"
          autoComplete="new-password"
          placeholder="Repeat your password"
          error={errors.confirm}
        />
 
        <div className="flex flex-col gap-1.5">
          <label className="flex items-start gap-2 text-sm text-[#DFC8CB]">
            <input
              type="checkbox"
              name="terms"
              className="mt-0.5 h-4 w-4 accent-[#C19A3C]"
            />
            I agree to the terms and privacy policy.
          </label>
          {errors.terms && (
            <p role="alert" className="text-sm text-[#F2A5A5]">
              {errors.terms}
            </p>
          )}
        </div>
 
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
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
 
      <p className="text-center text-sm text-[#DFC8CB]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-gold-light hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}


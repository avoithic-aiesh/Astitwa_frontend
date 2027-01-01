"use client";

import { useRef, useState, type FormEvent } from "react";

import { useAuth } from "@/components/auth/AuthContext";
import UserAvatar from "@/components/profile/UserAvatar";
import { changePassword, removeAvatar, updateProfile, uploadAvatar, type ProfileChanges } from "@/lib/auth";
import { ACCEPTED_IMAGE_ACCEPT, MAX_AVATAR_BYTES, imageFileProblem } from "@/lib/media";

const NAME_MIN = 2;
const NAME_MAX = 100;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;
// Mirrors the API: optional +, digits, spaces, dashes, brackets; 7 to 15 digits.
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

function phoneProblem(phone: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "").length;
  return PHONE_RE.test(phone) && digits >= 7 && digits <= 15
    ? null
    : "Enter a valid phone number, for example +977 9812345678.";
}

const inputClass =
  "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const labelClass = "mb-1 block text-sm font-medium text-foreground";
const buttonClass =
  "min-h-11 rounded-full bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60";

function Feedback({ error, success }: { error: string | null; success: string | null }) {
  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        {success}
      </p>
    );
  }
  return null;
}

function ProfilePhotoForm() {
  const { user, setCurrentUser } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!user) return null;

  async function run(action: () => Promise<Parameters<typeof setCurrentUser>[0]>, done: string, fallback: string) {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      setCurrentUser(await action());
      setSuccess(done);
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function handleFile() {
    const file = fileInput.current?.files?.[0];
    if (!file) return;
    const problem = imageFileProblem(file, MAX_AVATAR_BYTES);
    if (problem) {
      setSuccess(null);
      setError(problem);
      fileInput.current!.value = "";
      return;
    }
    void run(() => uploadAvatar(file), "Your photo has been updated.", "Could not upload your photo.");
  }

  return (
    <section aria-labelledby="profile-photo-heading" className="flex flex-col gap-4">
      <h2 id="profile-photo-heading" className="text-lg font-semibold text-foreground">
        Profile photo
      </h2>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <UserAvatar user={user} size="xl" />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {/* Visually hidden input; the label is its button and shows its keyboard focus. */}
            <input
              ref={fileInput}
              id="profile-photo"
              type="file"
              accept={ACCEPTED_IMAGE_ACCEPT}
              disabled={busy}
              onChange={handleFile}
              aria-describedby="profile-photo-hint"
              className="peer sr-only"
            />
            <label
              htmlFor="profile-photo"
              className={`${buttonClass} inline-flex cursor-pointer items-center peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary ${busy ? "pointer-events-none opacity-60" : ""}`}
            >
              {busy ? "Working…" : user.avatarUrl ? "Change photo" : "Upload photo"}
            </label>
            {user.avatarUrl && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void run(removeAvatar, "Your photo has been removed.", "Could not remove your photo.")}
                className="min-h-11 rounded-full border border-border px-6 text-sm font-semibold text-foreground transition-colors hover:border-primary disabled:opacity-60"
              >
                Remove photo
              </button>
            )}
          </div>
          <p id="profile-photo-hint" className="text-xs text-muted">
            JPEG, PNG or WebP, up to 2 MB. Your photo can be seen by anyone you interact with on Eventra.
          </p>
        </div>
      </div>
      <Feedback error={error} success={success} />
    </section>
  );
}

function ProfileDetailsForm() {
  const { user, setCurrentUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const trimmedName = fullName.trim();
  const trimmedPhone = phone.trim();
  const changes: ProfileChanges = {};
  if (trimmedName !== user?.fullName) changes.fullName = trimmedName;
  if (trimmedPhone !== (user?.phone ?? "")) changes.phone = trimmedPhone;
  const unchanged = Object.keys(changes).length === 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (trimmedName.length < NAME_MIN || trimmedName.length > NAME_MAX) {
      setError(`Your name must be ${NAME_MIN} to ${NAME_MAX} characters.`);
      return;
    }
    const problem = phoneProblem(trimmedPhone);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile(changes);
      setCurrentUser(updated);
      setFullName(updated.fullName);
      setPhone(updated.phone ?? "");
      setSuccess("Your details have been updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-labelledby="edit-details-heading" className="flex flex-col gap-4" noValidate>
      <h2 id="edit-details-heading" className="text-lg font-semibold text-foreground">
        Your details
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-full-name" className={labelClass}>
            Full name
          </label>
          <input
            id="profile-full-name"
            name="fullName"
            type="text"
            autoComplete="name"
            required
            minLength={NAME_MIN}
            maxLength={NAME_MAX}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="profile-phone" className={labelClass}>
            Phone <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="profile-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={20}
            placeholder="+977 9812345678"
            aria-describedby="profile-phone-hint"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputClass}
          />
          <p id="profile-phone-hint" className="mt-1 text-xs text-muted">
            Private. Only you and your organization&apos;s admins can see it.
          </p>
        </div>
      </div>
      <Feedback error={error} success={success} />
      <div>
        <button type="submit" disabled={saving || unchanged} className={buttonClass}>
          {saving ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}

function EmailPreferenceForm() {
  const { user, setCurrentUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!user) return null;
  const enabled = user.emailNotifications !== false;

  async function handleChange(next: boolean) {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      setCurrentUser(await updateProfile({ emailNotifications: next }));
      setSuccess(next ? "Email notifications are on." : "Email notifications are off.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your email preference.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="email-pref-heading" className="flex flex-col gap-3">
      <h2 id="email-pref-heading" className="text-lg font-semibold text-foreground">
        Email notifications
      </h2>
      <label htmlFor="email-notifications" className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          id="email-notifications"
          type="checkbox"
          checked={enabled}
          disabled={saving}
          onChange={(e) => void handleChange(e.target.checked)}
          aria-describedby="email-notifications-hint"
          className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
        />
        <span className="text-sm text-foreground">
          Email me event reminders, registration confirmations, task reminders and approval requests
        </span>
      </label>
      <p id="email-notifications-hint" className="text-xs text-muted">
        Security emails, such as password reset links, are always sent. In-app notifications are not affected.
      </p>
      <Feedback error={error} success={success} />
    </section>
  );
}

function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!currentPassword) {
      setError("Enter your current password.");
      return;
    }
    if (newPassword.length < PASSWORD_MIN || newPassword.length > PASSWORD_MAX) {
      setError(`Your new password must be ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess("Your password has been changed. You were signed out on other devices.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change your password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-labelledby="change-password-heading" className="flex flex-col gap-4" noValidate>
      <h2 id="change-password-heading" className="text-lg font-semibold text-foreground">
        Change password
      </h2>
      <div>
        <label htmlFor="current-password" className={labelClass}>
          Current password
        </label>
        <input
          id="current-password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new-password" className={labelClass}>
            New password
          </label>
          <input
            id="new-password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN}
            maxLength={PASSWORD_MAX}
            aria-describedby="new-password-hint"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={inputClass}
          />
          <p id="new-password-hint" className="mt-1 text-xs text-muted">
            At least {PASSWORD_MIN} characters.
          </p>
        </div>
        <div>
          <label htmlFor="confirm-password" className={labelClass}>
            Confirm new password
          </label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>
      <Feedback error={error} success={success} />
      <div>
        <button type="submit" disabled={saving} className={buttonClass}>
          {saving ? "Changing…" : "Change password"}
        </button>
      </div>
    </form>
  );
}

/** Account settings the signed-in user can change themselves. */
export default function ProfileSettings() {
  return (
    <section
      aria-label="Account settings"
      className="mt-6 flex flex-col gap-8 rounded-3xl border border-border bg-surface p-6 shadow-sm md:p-8"
    >
      <ProfilePhotoForm />
      <hr className="border-border" />
      <ProfileDetailsForm />
      <hr className="border-border" />
      <EmailPreferenceForm />
      <hr className="border-border" />
      <ChangePasswordForm />
    </section>
  );
}

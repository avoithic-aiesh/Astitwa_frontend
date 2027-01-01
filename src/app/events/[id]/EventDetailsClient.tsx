"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Tag,
  X,
} from "lucide-react";

import { useAuth } from "@/components/auth/AuthContext";
import OrganizerBadge from "@/components/events/OrganizerBadge";

import {
  getEvent,
  getMyRegistrations,
  registerForEvent,
  cancelRegistration,
} from "@/lib/events";

import { formatLongDate, formatTimeRange } from "@/lib/format";
import type { Event } from "@/lib/types";
import {
  getEventFormConfig,
  saveParticipantSubmission,
} from "@/lib/participantStore";
import type { EventRegistrationFormConfig } from "@/types/participant-management";

import StatusBadge from "@/components/events/StatusBadge";
import { getEventCover } from "@/components/events/EventCard";
import LoadingState from "@/components/common/LoadingState";
import PageContainer from "@/components/common/PageContainer";

type Props = {
  id: string;
};

export default function EventDetailsClient({ id }: Props) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const wantsRegister = searchParams.get("register") === "1";

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isRegistered, setIsRegistered] = useState(false);
  const [registrationCheckFailed, setRegistrationCheckFailed] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [formError, setFormError] = useState("");
  // Optional extras. The backend has no place to store these yet, so they are
  // validated here but not sent with the registration.
  // null = untouched, so the field shows the account value.
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [dietary, setDietary] = useState("");
  const [plusOneName, setPlusOneName] = useState("");
  const [formConfig, setFormConfig] =
    useState<EventRegistrationFormConfig | null>(null);
  const [customAnswers, setCustomAnswers] = useState<
    Record<string, string | boolean>
  >({});
  const [customErrors, setCustomErrors] = useState<Record<string, string>>({});

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Opens the form once after returning from login (?register=1).
  const autoOpened = useRef(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    setRegistrationCheckFailed(false);

    try {
      const [eventData, loadedFormConfig] = await Promise.all([
        getEvent(id),
        getEventFormConfig(id).catch(() => null),
      ]);
      setEvent(eventData);
      setFormConfig(loadedFormConfig);

      if (user) {
        try {
          const registrations = await getMyRegistrations();

          setIsRegistered(
            registrations.some(
              (registration) => registration.event.id === eventData.id
            )
          );
        } catch {
          setRegistrationCheckFailed(true);
        }
      } else {
        setIsRegistered(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load event details."
      );
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    if (authLoading) return;

    let active = true;

    async function run() {
      await loadDetails();
    }

    if (active) {
      run();
    }

    return () => {
      active = false;
    };
  }, [authLoading, loadDetails]);

  // After login, show the registration form automatically.
  useEffect(() => {
    if (!wantsRegister || autoOpened.current) return;
    if (loading || authLoading || !event || !user) return;
    if (registrationCheckFailed) return;

    autoOpened.current = true;
    if (!isRegistered) setShowForm(true);
    router.replace(`/events/${id}`, { scroll: false });
  }, [
    wantsRegister,
    loading,
    authLoading,
    event,
    user,
    isRegistered,
    registrationCheckFailed,
    id,
    router,
  ]);

  function closeForm() {
    setShowForm(false);
    setFormError("");
  }

  // Modal: close on Escape and lock page scroll while open.
  const modalOpen = showForm && !!user && !isRegistered;
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !actionLoading) closeForm();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [modalOpen, actionLoading]);

  function handleRegisterClick() {
    setSuccessMessage("");
    setActionError("");

    if (!user) {
      const next = `/events/${id}?register=1`;
      router.push(`/login?next=${encodeURIComponent(next)}`);
      return;
    }

    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!event || !user) return;

    const nameValue = (name ?? user.fullName).trim();
    const emailValue = (email ?? user.email).trim();
    const nameInvalid = nameValue.length < 2;
    const emailInvalid = !/^\S+@\S+\.\S+$/.test(emailValue);
    setNameError(nameInvalid ? "Enter your name." : "");
    setEmailError(emailInvalid ? "Enter a valid email address." : "");

    const phoneValue = phone.trim();
    const phoneInvalid = phoneValue !== "" && !/^\+?[0-9\s-]{7,15}$/.test(phoneValue);
    setPhoneError(phoneInvalid ? "Enter a valid phone number." : "");

    const nextCustomErrors: Record<string, string> = {};
    if (formConfig?.enabled) {
      for (const field of formConfig.fields) {
        if (!field.required) continue;
        const val = customAnswers[field.id];
        const empty =
          field.type === "checkbox"
            ? val !== true
            : typeof val !== "string" || val.trim() === "";
        if (empty) {
          nextCustomErrors[field.id] = `Please complete "${field.label}".`;
        }
      }
    }
    setCustomErrors(nextCustomErrors);

    const needsConfirm = formConfig ? formConfig.requireConfirmation : true;
    setFormError(
      !needsConfirm || confirmed
        ? ""
        : "Please confirm your details to continue."
    );

    if (
      nameInvalid ||
      emailInvalid ||
      phoneInvalid ||
      Object.keys(nextCustomErrors).length > 0 ||
      (needsConfirm && !confirmed)
    ) {
      return;
    }

    setActionLoading(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await registerForEvent(event.id);
      await saveParticipantSubmission(event.id, {
        phone: phoneValue || undefined,
        notes: notes.trim() || undefined,
        dietary: dietary.trim() || undefined,
        plusOneCount: plusOneName.trim() ? 1 : 0,
        plusOneName: plusOneName.trim() || undefined,
        customAnswers,
      }).catch(() => {});
      setIsRegistered(true);
      setShowForm(false);
      setConfirmed(false);
      setName(null);
      setEmail(null);
      setPhone("");
      setNotes("");
      setDietary("");
      setPlusOneName("");
      setCustomAnswers({});
      setCustomErrors({});
      setSuccessMessage(
        formConfig?.confirmationMessage ||
          "You have successfully registered for this event."
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to process your registration.";

      if (/already registered/i.test(message)) {
        setIsRegistered(true);
        setShowForm(false);
      } else {
        setActionError(message);
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    if (!event) return;

    setActionLoading(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await cancelRegistration(event.id);
      setIsRegistered(false);
      setSuccessMessage("Your registration has been cancelled successfully.");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to cancel your registration."
      );
    } finally {
      setActionLoading(false);
    }
  }

  if (loading || authLoading) {
    return (
      <PageContainer>
        <LoadingState message="Loading event details..." />
      </PageContainer>
    );
  }

  if (error || !event) {
    return (
      <PageContainer>
        <div className="py-12 text-center">
          <h1 className="text-2xl font-bold text-foreground">
            Unable to load event
          </h1>

          <p className="mt-3 text-muted">
            {error || "Event not found."}
          </p>

          <Link
            href="/events"
            className="mt-6 inline-block font-medium text-primary hover:underline"
          >
            Browse all events
          </Link>
        </div>
      </PageContainer>
    );
  }

  const isCancelled = event.status === "CANCELLED";
  const isEnded = new Date(event.endsAt) < new Date(Date.now());

  const registeredCount = event.registeredCount;
  const isFull =
    typeof registeredCount === "number" &&
    registeredCount >= event.capacity &&
    !isRegistered;

  const coverSrc = getEventCover(event);
  const canRegister = !isCancelled && !isEnded && !isFull;

  return (
    <PageContainer>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Left: image */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-gradient-to-br from-primary via-secondary to-gold lg:sticky lg:top-24 lg:self-start">
          <Image
            src={coverSrc}
            alt={event.title}
            fill
            priority
            unoptimized={!coverSrc.startsWith("/")}
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        {/* Right: details + registration */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {event.category && (
              <span className="rounded-md bg-rose-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                {event.category}
              </span>
            )}
            {event.status !== "PUBLISHED" && <StatusBadge status={event.status} />}
          </div>

          <h1 className="font-display mt-3 text-3xl font-bold text-foreground sm:text-4xl">
            {event.title}
          </h1>
          <OrganizerBadge event={event} className="mt-3" />

          <ul className="mt-6 space-y-3 text-foreground">
            <li className="flex items-start gap-3">
              <CalendarDays aria-label="Date" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <span>{formatLongDate(event.startsAt)}</span>
            </li>
            <li className="flex items-start gap-3">
              <Clock aria-label="Time" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <span>{formatTimeRange(event.startsAt, event.endsAt)}</span>
            </li>
            <li className="flex items-start gap-3">
              <MapPin aria-label="Location" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <span className="flex flex-col">
                <span>{event.venue}</span>
                {(event.address || event.city) && (
                  <span className="text-sm text-muted">
                    {[event.address, event.city].filter(Boolean).join(", ")}
                  </span>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    [event.venue, event.address, event.city].filter(Boolean).join(", ")
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center self-start text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Open in Maps
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </span>
            </li>
            {event.tags && event.tags.length > 0 && (
              <li className="flex items-start gap-3">
                <Tag aria-label="Tags" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <span className="flex flex-wrap gap-2">
                  {event.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-border px-2 py-0.5 text-xs text-muted"
                    >
                      {tag}
                    </span>
                  ))}
                </span>
              </li>
            )}
          </ul>

          {event.description && (
            <div className="mt-6 border-t border-border pt-6">
              <h2 className="text-lg font-semibold text-foreground">
                About this event
              </h2>
              <p className="mt-3 whitespace-pre-line leading-7 text-muted">
                {event.description}
              </p>
            </div>
          )}

          {/* Registration */}
          <div className="mt-8 rounded-lg border border-border bg-surface p-5 shadow-xs">
            {isCancelled ? (
              <p className="text-sm font-medium text-red-700">
                Registration is unavailable because this event has been cancelled.
              </p>
            ) : isEnded ? (
              <p className="text-sm font-medium text-muted">
                This event has ended. Registration is closed.
              </p>
            ) : isRegistered ? (
              <div>
                <p className="flex items-center gap-2 font-semibold text-green-700">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  You&apos;re registered for this event
                </p>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={actionLoading}
                  className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLoading ? "Please wait..." : "Cancel Registration"}
                </button>
              </div>
            ) : (
              <div>
                {registrationCheckFailed && (
                  <p className="mb-3 text-sm text-amber-700" role="status">
                    We could not check your registration status. Please refresh the page and try again.
                  </p>
                )}
                {isFull && (
                  <p className="mb-3 text-sm font-medium text-red-700">
                    This event is full. Registration is unavailable.
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleRegisterClick}
                  disabled={!canRegister || registrationCheckFailed}
                  className="w-full rounded-lg bg-primary px-6 py-3 text-base font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Register for Event
                </button>
                {!user && canRegister && (
                  <p className="mt-2 text-center text-xs text-muted">
                    You&apos;ll be asked to log in first.
                  </p>
                )}
              </div>
            )}

            {successMessage && (
              <p className="mt-4 text-sm font-medium text-green-700" role="status">
                {successMessage}
              </p>
            )}

            {actionError && (
              <p className="mt-4 text-sm font-medium text-red-700" role="alert">
                {actionError}
              </p>
            )}
          </div>
        </div>
      </div>
      {showForm && user && !isRegistered && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !actionLoading) closeForm();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reg-title"
            className="relative w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={closeForm}
              disabled={actionLoading}
              aria-label="Close"
              className="absolute right-3 top-3 rounded-full p-1.5 text-muted transition hover:bg-rose-soft hover:text-primary disabled:opacity-50"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {event.title}
            </p>
            <h2 id="reg-title" className="font-display mt-1 text-2xl font-bold text-foreground">
              Confirm your registration
            </h2>
            <p className="mb-5 mt-1 text-sm text-muted">
              {formatLongDate(event.startsAt)} · {event.venue}
            </p>
          <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-labelledby="reg-title">

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-name" className="text-sm font-medium text-foreground">
                  Name
                </label>
                <input
                  id="reg-name"
                  autoComplete="name"
                  value={name ?? user.fullName}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={!!nameError}
                  aria-describedby={nameError ? "reg-name-error" : undefined}
                  className={`rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-primary ${
                    nameError ? "border-red-600" : "border-border"
                  }`}
                />
                {nameError && (
                  <p id="reg-name-error" role="alert" className="text-sm text-red-600">
                    {nameError}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-email" className="text-sm font-medium text-foreground">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email ?? user.email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!emailError}
                  aria-describedby={emailError ? "reg-email-error" : undefined}
                  className={`rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-primary ${
                    emailError ? "border-red-600" : "border-border"
                  }`}
                />
                {emailError && (
                  <p id="reg-email-error" role="alert" className="text-sm text-red-600">
                    {emailError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-phone" className="text-sm font-medium text-foreground">
                Phone <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={!!phoneError}
                aria-describedby={phoneError ? "reg-phone-error" : undefined}
                placeholder="+977 98XXXXXXXX"
                className={`rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-primary ${
                  phoneError ? "border-red-600" : "border-border"
                }`}
              />
              {phoneError && (
                <p id="reg-phone-error" role="alert" className="text-sm text-red-600">
                  {phoneError}
                </p>
              )}
            </div>

            {formConfig?.enabled && formConfig.fields.length > 0 && (
              <div className="space-y-3 border-t border-border pt-3">
                {formConfig.fields.map((field) => (
                  <div key={field.id} className="flex flex-col gap-1.5">
                    {field.type === "checkbox" ? (
                      <label className="flex items-start gap-2 text-sm text-foreground">
                        <input
                          type="checkbox"
                          checked={Boolean(customAnswers[field.id])}
                          onChange={(e) => {
                            setCustomAnswers((prev) => ({
                              ...prev,
                              [field.id]: e.target.checked,
                            }));
                            if (e.target.checked) {
                              setCustomErrors((prev) => {
                                const copy = { ...prev };
                                delete copy[field.id];
                                return copy;
                              });
                            }
                          }}
                          className="mt-0.5 accent-primary"
                        />
                        <span>
                          {field.label}
                          {field.required && (
                            <span className="ml-1 text-red-600">*</span>
                          )}
                        </span>
                      </label>
                    ) : (
                      <>
                        <label
                          htmlFor={`custom-${field.id}`}
                          className="text-sm font-medium text-foreground"
                        >
                          {field.label}
                          {field.required ? (
                            <span className="ml-1 text-red-600">*</span>
                          ) : (
                            <span className="ml-1 font-normal text-muted">
                              (optional)
                            </span>
                          )}
                        </label>
                        {field.type === "select" ? (
                          <select
                            id={`custom-${field.id}`}
                            value={String(customAnswers[field.id] ?? "")}
                            onChange={(e) => {
                              setCustomAnswers((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }));
                              setCustomErrors((prev) => {
                                const copy = { ...prev };
                                delete copy[field.id];
                                return copy;
                              });
                            }}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                          >
                            <option value="">Select an option...</option>
                            {(field.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === "textarea" ? (
                          <textarea
                            id={`custom-${field.id}`}
                            rows={2}
                            value={String(customAnswers[field.id] ?? "")}
                            onChange={(e) => {
                              setCustomAnswers((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }));
                              setCustomErrors((prev) => {
                                const copy = { ...prev };
                                delete copy[field.id];
                                return copy;
                              });
                            }}
                            placeholder={field.placeholder}
                            className="resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                          />
                        ) : (
                          <input
                            id={`custom-${field.id}`}
                            type={field.type}
                            value={String(customAnswers[field.id] ?? "")}
                            onChange={(e) => {
                              setCustomAnswers((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }));
                              setCustomErrors((prev) => {
                                const copy = { ...prev };
                                delete copy[field.id];
                                return copy;
                              });
                            }}
                            placeholder={field.placeholder}
                            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                          />
                        )}
                      </>
                    )}
                    {customErrors[field.id] && (
                      <p role="alert" className="text-xs text-red-600">
                        {customErrors[field.id]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {formConfig?.collectDietary && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-dietary" className="text-sm font-medium text-foreground">
                  Dietary / Seating Preference <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  id="reg-dietary"
                  type="text"
                  value={dietary}
                  onChange={(e) => setDietary(e.target.value)}
                  placeholder="Vegetarian, vegan, front-row accessibility..."
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
            )}

            {formConfig?.allowPlusOne && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-plus-one" className="text-sm font-medium text-foreground">
                  Accompanying Guest (+1 Name) <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  id="reg-plus-one"
                  type="text"
                  value={plusOneName}
                  onChange={(e) => setPlusOneName(e.target.value)}
                  placeholder="Companion full name if bringing a guest"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-notes" className="text-sm font-medium text-foreground">
                Notes <span className="font-normal text-muted">(optional)</span>
              </label>
              <textarea
                id="reg-notes"
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Dietary needs, accessibility requests, etc."
                className="resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="flex items-start gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => {
                    setConfirmed(e.target.checked);
                    if (e.target.checked) setFormError("");
                  }}
                  aria-invalid={!!formError}
                  aria-describedby={formError ? "reg-confirm-error" : undefined}
                  className="mt-0.5 accent-primary"
                />
                I confirm my details are correct and I plan to attend this event.
              </label>
              {formError && (
                <p id="reg-confirm-error" role="alert" className="mt-1.5 text-sm text-red-600">
                  {formError}
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {actionLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {actionLoading ? "Registering..." : "Confirm Registration"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                disabled={actionLoading}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:border-primary hover:text-primary disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
          </div>
        </div>
      )}
    </PageContainer>
  );
}

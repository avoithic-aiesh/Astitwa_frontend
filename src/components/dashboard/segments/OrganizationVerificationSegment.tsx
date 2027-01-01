"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Circle, ShieldCheck, Upload } from "lucide-react";

import { useAuth } from "@/components/auth/AuthContext";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import ApplicationDetails from "@/components/organization/ApplicationDetails";
import DocumentList from "@/components/organization/DocumentList";
import VerificationStatusBadge from "@/components/platform/VerificationStatusBadge";
import { formatDateTime } from "@/lib/format";
import {
  ACCEPTED_DOCUMENT_TYPES,
  DOCUMENT_TYPES,
  DOCUMENT_TYPE_LABELS,
  MAX_DOCUMENTS,
  MAX_DOCUMENT_BYTES,
  ORGANIZATION_TYPES,
  ORGANIZATION_TYPE_LABELS,
  deleteDocument,
  downloadOwnDocument,
  getOwnVerification,
  saveApplication,
  submitApplication,
  uploadDocument,
  type DocumentType,
  type OrganizationApplication,
  type OrganizationType,
  type OwnVerification,
} from "@/lib/organization";
import { isOrganizationOwner } from "@/lib/roles";

const inputClass =
  "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const labelClass = "mb-1 block text-sm font-medium text-foreground";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60";
const cardClass = "flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs";

type FormState = Record<keyof OrganizationApplication, string>;

const TEXT_FIELDS: {
  key: Exclude<keyof OrganizationApplication, "organizationType">;
  label: string;
  type: string;
  autoComplete?: string;
  maxLength: number;
  hint?: string;
  required?: boolean;
}[] = [
  { key: "contactPhone", label: "Contact phone", type: "tel", autoComplete: "tel", maxLength: 30, required: true },
  { key: "address", label: "Address", type: "text", autoComplete: "street-address", maxLength: 200, required: true },
  { key: "registrationNumber", label: "Registration number", type: "text", maxLength: 60, hint: "From your registration certificate, if you have one." },
  { key: "panNumber", label: "PAN number", type: "text", maxLength: 20, hint: "9 digits." },
  { key: "website", label: "Website", type: "url", autoComplete: "url", maxLength: 200, hint: "Starts with https://" },
];

function toFormState(application: OrganizationApplication): FormState {
  return {
    organizationType: application.organizationType ?? "",
    registrationNumber: application.registrationNumber ?? "",
    panNumber: application.panNumber ?? "",
    contactPhone: application.contactPhone ?? "",
    address: application.address ?? "",
    website: application.website ?? "",
  };
}

function StatusSummary({ data }: { data: OwnVerification }) {
  const { organization, editable } = data;
  const { verificationStatus: status, submittedAt, verificationNote } = organization;

  let message: string;
  if (status === "VERIFIED") message = "Your organization is verified. Published events are visible to the public.";
  else if (status === "SUSPENDED") message = "Your organization is suspended. Contact the Eventra team to resolve this.";
  else if (submittedAt) message = `Your application was submitted on ${formatDateTime(submittedAt)} and is being reviewed.`;
  else if (status === "REJECTED") message = "Your application was not approved. Fix the problem below and submit it again.";
  else message = "Tell us about your organization and upload supporting documents, then submit for review.";

  return (
    <section aria-labelledby="verification-status-heading" className={cardClass}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="verification-status-heading" className="text-lg font-semibold text-foreground">
          Status
        </h2>
        <VerificationStatusBadge status={status} />
        {status === "PENDING" && (
          <span className="text-xs font-semibold text-muted">
            {submittedAt ? "Under review" : editable ? "Draft" : ""}
          </span>
        )}
      </div>
      <p className="text-sm text-muted">{message}</p>
      {verificationNote && (status === "REJECTED" || status === "SUSPENDED") && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <p className="font-semibold">Reason from the Eventra team</p>
          <p className="mt-1">{verificationNote}</p>
        </div>
      )}
    </section>
  );
}

function ApplicationForm({
  initial,
  onSaved,
}: {
  initial: OrganizationApplication;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState<FormState>(() => toFormState(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function update(key: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveApplication({
        organizationType: (form.organizationType || null) as OrganizationType | null,
        registrationNumber: form.registrationNumber,
        panNumber: form.panNumber,
        contactPhone: form.contactPhone,
        address: form.address,
        website: form.website,
      });
      setSaved(true);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-labelledby="application-form-heading" className={cardClass} noValidate>
      <h2 id="application-form-heading" className="text-lg font-semibold text-foreground">
        Organization details
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="organization-type" className={labelClass}>
            Organization type <span className="text-red-700">*</span>
          </label>
          <select
            id="organization-type"
            value={form.organizationType}
            onChange={(e) => update("organizationType", e.target.value)}
            className={inputClass}
            required
          >
            <option value="">Choose a type</option>
            {ORGANIZATION_TYPES.map((type) => (
              <option key={type} value={type}>
                {ORGANIZATION_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        {TEXT_FIELDS.map((field) => (
          <div key={field.key} className={field.key === "address" ? "sm:col-span-2" : undefined}>
            <label htmlFor={`application-${field.key}`} className={labelClass}>
              {field.label} {field.required && <span className="text-red-700">*</span>}
            </label>
            <input
              id={`application-${field.key}`}
              type={field.type}
              autoComplete={field.autoComplete}
              maxLength={field.maxLength}
              required={field.required}
              aria-describedby={field.hint ? `application-${field.key}-hint` : undefined}
              value={form[field.key]}
              onChange={(e) => update(field.key, e.target.value)}
              className={inputClass}
            />
            {field.hint && (
              <p id={`application-${field.key}-hint`} className="mt-1 text-xs text-muted">
                {field.hint}
              </p>
            )}
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {saved && !error && (
        <p role="status" className="text-sm text-emerald-700">
          Details saved.
        </p>
      )}
      <div>
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}

function UploadForm({ disabled, onUploaded }: { disabled: boolean; onUploaded: () => Promise<void> }) {
  const [documentType, setDocumentType] = useState<DocumentType>("REGISTRATION_CERTIFICATE");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!file) {
      setError("Choose a file to upload.");
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      setError("File must be 5 MB or smaller.");
      return;
    }
    if (file.type && !ACCEPTED_DOCUMENT_TYPES.split(",").includes(file.type)) {
      setError("Only PDF, PNG, JPEG or WebP files are accepted.");
      return;
    }
    setUploading(true);
    try {
      await uploadDocument(documentType, file);
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      await onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the file.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Upload a document" className="flex flex-col gap-3" noValidate>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="document-type" className={labelClass}>
            Document type
          </label>
          <select
            id="document-type"
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value as DocumentType)}
            className={inputClass}
          >
            {DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {DOCUMENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="document-file" className={labelClass}>
            File
          </label>
          <input
            ref={fileInput}
            id="document-file"
            type="file"
            accept={ACCEPTED_DOCUMENT_TYPES}
            aria-describedby="document-file-hint"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block min-h-11 w-full text-sm text-foreground file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-rose-soft file:px-4 file:text-sm file:font-semibold file:text-primary"
          />
          <p id="document-file-hint" className="mt-1 text-xs text-muted">
            PDF, PNG, JPEG or WebP, up to 5 MB.
          </p>
        </div>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div>
        <button type="submit" disabled={disabled || uploading} className={primaryButton}>
          <Upload size={16} aria-hidden="true" />
          {uploading ? "Uploading…" : "Upload document"}
        </button>
      </div>
    </form>
  );
}

function SubmitPanel({ missing, onSubmitted }: { missing: string[]; onSubmitted: () => Promise<void> }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = missing.length === 0;
  const checklist = ["organization type", "contact phone", "address", "at least one supporting document"];

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      await submitApplication();
      await onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit the application.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="submit-heading" className={cardClass}>
      <h2 id="submit-heading" className="text-lg font-semibold text-foreground">
        Submit for review
      </h2>
      <ul className="flex flex-col gap-2 text-sm" aria-label="Required before submitting">
        {checklist.map((item) => {
          const done = !missing.includes(item);
          return (
            <li key={item} className={`flex items-center gap-2 ${done ? "text-foreground" : "text-muted"}`}>
              {done ? (
                <CheckCircle2 size={18} aria-hidden="true" className="text-emerald-600" />
              ) : (
                <Circle size={18} aria-hidden="true" />
              )}
              <span className="first-letter:uppercase">{item}</span>
              <span className="sr-only">{done ? "(done)" : "(missing)"}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted">
        After you submit, the details and documents are locked while the Eventra team reviews them.
      </p>
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div>
        <button type="button" disabled={!ready || submitting} onClick={() => void handleSubmit()} className={primaryButton}>
          <ShieldCheck size={16} aria-hidden="true" />
          {submitting ? "Submitting…" : "Submit application"}
        </button>
      </div>
    </section>
  );
}

/** The organization's verification application: details, documents and submission. */
export function OrganizationVerificationSegment() {
  const { user } = useAuth();
  const isOwner = isOrganizationOwner(user);
  const [data, setData] = useState<OwnVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getOwnVerification());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your verification details.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState message="Loading verification..." />;
  if (error || !data) {
    return <ErrorState message={error ?? "Could not load your verification details."} onRetry={() => void load()} />;
  }

  const canEdit = isOwner && data.editable;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-bold text-primary">Organization verification</h1>
        <p className="mt-1 text-sm text-muted">
          Verified organizations can publish events to the public. The Eventra team checks the details you give here.
        </p>
      </header>

      {notice && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      <StatusSummary data={data} />

      {!isOwner && data.editable && (
        <p className="rounded-lg border border-border bg-background p-3 text-sm text-muted">
          Only the organization owner can edit and submit the application.
        </p>
      )}

      {canEdit ? (
        <ApplicationForm initial={data.organization.application} onSaved={load} />
      ) : (
        <section aria-labelledby="application-heading" className={cardClass}>
          <h2 id="application-heading" className="text-lg font-semibold text-foreground">
            Organization details
          </h2>
          <ApplicationDetails application={data.organization.application} />
        </section>
      )}

      <section aria-labelledby="documents-heading" className={cardClass}>
        <h2 id="documents-heading" className="text-lg font-semibold text-foreground">
          Supporting documents
        </h2>
        <p className="text-sm text-muted">
          For example your registration certificate, PAN/VAT certificate, or a letter authorizing you to act for the
          organization. Only you, your admins and the Eventra review team can see these files.
        </p>
        <DocumentList
          documents={data.documents}
          onDownload={downloadOwnDocument}
          onDelete={
            canEdit
              ? async (document) => {
                  await deleteDocument(document.id);
                  await load();
                }
              : undefined
          }
        />
        {canEdit && (
          <UploadForm disabled={data.documents.length >= MAX_DOCUMENTS} onUploaded={load} />
        )}
        {canEdit && data.documents.length >= MAX_DOCUMENTS && (
          <p className="text-sm text-muted">You have reached the limit of {MAX_DOCUMENTS} documents.</p>
        )}
      </section>

      {canEdit && (
        <SubmitPanel
          missing={data.missing}
          onSubmitted={async () => {
            setNotice("Application submitted. We will notify you when the review is done.");
            await load();
          }}
        />
      )}
    </div>
  );
}

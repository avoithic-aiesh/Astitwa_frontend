"use client";

import { useState } from "react";
import { Download, FileText, Trash2 } from "lucide-react";

import { formatFileSize } from "@/lib/files";
import { formatDate } from "@/lib/format";
import { DOCUMENT_TYPE_LABELS, type VerificationDocument } from "@/lib/organization";

type Props = {
  documents: VerificationDocument[];
  onDownload: (document: VerificationDocument) => Promise<void>;
  /** Shown only when given (the owner, while the application is editable). */
  onDelete?: (document: VerificationDocument) => Promise<void>;
  emptyMessage?: string;
};

/** Supporting documents of a verification application, with download (and delete). */
export default function DocumentList({
  documents,
  onDownload,
  onDelete,
  emptyMessage = "No documents uploaded yet.",
}: Props) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(document: VerificationDocument, action: (d: VerificationDocument) => Promise<void>) {
    setBusyId(document.id);
    setError(null);
    try {
      await action(document);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {documents.length === 0 ? (
        <p className="text-sm text-muted">{emptyMessage}</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {documents.map((document) => (
            <li key={document.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <FileText size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {DOCUMENT_TYPE_LABELS[document.documentType]}
                  </p>
                  <p className="truncate text-sm text-muted" title={document.originalName}>
                    {document.originalName}
                  </p>
                  <p className="text-xs text-muted">
                    {formatFileSize(document.sizeBytes)} · Uploaded {formatDate(document.createdAt)}
                    {document.uploadedByName ? ` by ${document.uploadedByName}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  disabled={busyId === document.id}
                  onClick={() => void run(document, onDownload)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold text-foreground transition hover:border-primary disabled:opacity-60"
                >
                  <Download size={16} aria-hidden="true" />
                  Download<span className="sr-only"> {document.originalName}</span>
                </button>
                {onDelete && (
                  <button
                    type="button"
                    disabled={busyId === document.id}
                    onClick={() => void run(document, onDelete)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-red-300 px-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Remove<span className="sr-only"> {document.originalName}</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

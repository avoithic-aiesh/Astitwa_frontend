// Private file uploads (verification documents, task attachments): the formats
// and size the API accepts. The server checks each file's real type as well.
export const ACCEPTED_FILE_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
export const ACCEPTED_FILE_ACCEPT = ACCEPTED_FILE_TYPES.join(",");
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Problem with the chosen file, or null when it can be uploaded. */
export function fileProblem(file: File): string | null {
  if (file.size > MAX_FILE_BYTES) return "File must be 5 MB or smaller.";
  if (file.type && !ACCEPTED_FILE_TYPES.includes(file.type)) {
    return "Only PDF, PNG, JPEG or WebP files are accepted.";
  }
  return null;
}

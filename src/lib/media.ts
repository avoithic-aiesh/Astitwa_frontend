// Public images (event photos, media library), stored by the backend.
import { apiRequest, backendUrl } from "./api";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ACCEPTED_IMAGE_ACCEPT = ACCEPTED_IMAGE_TYPES.join(",");
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/** Problem with the chosen file, or null when it can be uploaded. */
export function imageFileProblem(file: File, maxBytes = MAX_IMAGE_BYTES): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return "Only JPEG, PNG or WebP images are accepted.";
  }
  if (file.size > maxBytes) {
    return `Image must be ${Math.round(maxBytes / (1024 * 1024))} MB or smaller.`;
  }
  return null;
}

/**
 * Uploads an image for the signed-in admin's organization and returns its public
 * URL. The server checks the file's real type, so the browser's claim is not trusted.
 */
export async function uploadImage(file: File): Promise<string> {
  const res = await apiRequest<{ image: { id: string; path: string } }>("/media/images", {
    method: "POST",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  return backendUrl(res.image.path);
}

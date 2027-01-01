import type { ScheduleConflict } from "./types";

const API = process.env.NEXT_PUBLIC_API_URL;
const TOKEN_KEY = "auth_token";

function getToken(): string | null {
  if (typeof window === "undefined") return null;

  return sessionStorage.getItem(TOKEN_KEY);
}

/** Absolute URL of a backend path such as "/api/media/images/<id>". */
export function backendUrl(path: string): string {
  if (!API) {
    throw new Error("Backend API URL is not configured.");
  }
  return `${API.replace(/\/+$/, "")}${path}`;
}

export interface ApiError extends Error {
  /** HTTP status of the failed response (absent when the server was unreachable). */
  status?: number;
  conflicts?: readonly ScheduleConflict[];
}

export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: RequestInit = {},
  config: { silentUnauthorized?: boolean } = {}
): Promise<T> {
  if (!API) {
    throw new Error("Backend API URL is not configured.");
  }

  const headers = new Headers(options.headers);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const isAuthEntry =
    path === "/auth/login" || path === "/auth/signup";

  const token = isAuthEntry ? null : getToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;

  try {
    const baseURL = API.replace(/\/+$/, "");

    response = await fetch(`${baseURL}/api${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  }

  const responseText = await response.text();

  let body: Record<string, unknown> = {};

  if (responseText) {
    try {
      body = JSON.parse(responseText);
    } catch {
      body = {};
    }
  }

  if (response.status === 401 && token) {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(TOKEN_KEY);

      if (!config.silentUnauthorized) {
        window.dispatchEvent(new Event("auth:unauthorized"));
      }
    }
  }

  if (!response.ok) {
    const message =
      typeof body.message === "string"
        ? body.message
        : "Something went wrong.";

    // Extract conflicts array if present (for 409 schedule conflicts)
    const conflicts = body.conflicts as readonly ScheduleConflict[] | undefined;

    const error = new Error(message) as ApiError;
    error.status = response.status;
    error.conflicts = conflicts;

    throw error;
  }

  return body as T;
}

/**
 * Downloads a protected file (the request carries the session token) and asks the
 * browser to save it. Use for private documents that a plain link cannot open.
 */
export async function apiDownload(path: string, fallbackName: string): Promise<void> {
  if (!API) {
    throw new Error("Backend API URL is not configured.");
  }

  const token = getToken();
  let response: Response;

  try {
    response = await fetch(`${API.replace(/\/+$/, "")}/api${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      sessionStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    let message = "Could not download the file.";
    try {
      const body = await response.json();
      if (typeof body.message === "string") message = body.message;
    } catch {
      // Not JSON: keep the generic message.
    }
    const error = new Error(message) as ApiError;
    error.status = response.status;
    throw error;
  }

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

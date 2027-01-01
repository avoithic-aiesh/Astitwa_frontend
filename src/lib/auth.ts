
import { apiRequest } from "./api";
import type { User, UserRole, UserStatus } from "./types";

export type { User, UserRole, UserStatus };

const TOKEN_KEY = "auth_token";

export async function signup(
  name: string,
  email: string,
  password: string
): Promise<User> {
  const { user } = await apiRequest<{ user: User }>(
    "/auth/signup",
    {
      method: "POST",
      body: JSON.stringify({
        fullName: name,
        email,
        password,
      }),
    }
  );

  return user;
}

export async function login(
  email: string,
  password: string
): Promise<User> {
  const { token, user } = await apiRequest<{
    token: string;
    user: User;
  }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  if (!token) {
    throw new Error(
      "Login response did not contain an authentication token."
    );
  }

  sessionStorage.setItem(TOKEN_KEY, token);

  return user;
}

export async function logout(): Promise<void> {
  sessionStorage.removeItem(TOKEN_KEY);
}

export async function getSession(): Promise<User | null> {
  if (typeof window === "undefined") return null;

  const token = sessionStorage.getItem(TOKEN_KEY);

  if (!token) return null;

  try {
    const { user } = await apiRequest<{ user: User }>(
      "/auth/me",
      {},
      { silentUnauthorized: true }
    );

    return user;
  } catch {
    sessionStorage.removeItem(TOKEN_KEY);
    return null;
  }
}

export type ProfileChanges = {
  fullName?: string;
  /** An empty string removes the phone number. */
  phone?: string;
  /** Reminder and update emails (security emails are always sent). */
  emailNotifications?: boolean;
};

/** Updates the signed-in user's own details and returns the updated user. */
export async function updateProfile(changes: ProfileChanges): Promise<User> {
  const { user } = await apiRequest<{ user: User }>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(changes),
  });

  return user;
}

/** Replaces the profile photo with the file's bytes; the server checks the real type. */
export async function uploadAvatar(file: File): Promise<User> {
  const { user } = await apiRequest<{ user: User }>("/auth/me/avatar", {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });

  return user;
}

/** Removes the profile photo. */
export async function removeAvatar(): Promise<User> {
  const { user } = await apiRequest<{ user: User }>("/auth/me/avatar", { method: "DELETE" });

  return user;
}

/**
 * Changes the signed-in user's password. Rejects when the current password is wrong.
 * Every other session is signed out; this one continues with the fresh token.
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const { token } = await apiRequest<{ token: string }>("/auth/me/password", {
    method: "PUT",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  sessionStorage.setItem(TOKEN_KEY, token);
}

/** Asks for a reset link. The answer is the same whether or not the account exists. */
export async function requestPasswordReset(email: string): Promise<string> {
  const { message } = await apiRequest<{ message: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return message;
}

/** Sets a new password with the token from a reset link. */
export async function resetPassword(token: string, newPassword: string): Promise<string> {
  const { message } = await apiRequest<{ message: string }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
  });
  return message;
}

import { apiRequest } from "./api";
import type { OrganizationRole, User, UserStatus } from "./types";

export async function getOrganizationUsers(): Promise<User[]> {
  const body = await apiRequest<{ users: User[] }>("/users");
  return body.users ?? [];
}

export async function createOrganizationUser(input: {
  fullName: string;
  email: string;
  password: string;
  role: OrganizationRole;
}): Promise<User> {
  const body = await apiRequest<{ user: User }>("/users", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return body.user;
}

export async function updateOrganizationUserRole(
  userId: string,
  role: OrganizationRole
): Promise<User> {
  const body = await apiRequest<{ user: User }>(
    `/users/${encodeURIComponent(userId)}/role`,
    {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }
  );
  return body.user;
}

export async function updateOrganizationUserStatus(
  userId: string,
  status: UserStatus
): Promise<User> {
  const body = await apiRequest<{ user: User }>(
    `/users/${encodeURIComponent(userId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
  return body.user;
}

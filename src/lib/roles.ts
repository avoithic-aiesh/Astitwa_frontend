import type { User } from "./types";

type MaybeUser = Pick<User, "role"> | null | undefined;

/** Platform operator: verifies organizations, manages admin accounts. */
export function isSuperAdmin(user: MaybeUser): boolean {
  return user?.role === "SUPER_ADMIN";
}

/** Organization account with access to the admin dashboard. */
export function isOrganizationAdmin(user: MaybeUser): boolean {
  return user?.role === "ADMIN";
}

/** Organization staff who work on tasks assigned to them. */
export function isEmployee(user: MaybeUser): boolean {
  return user?.role === "EMPLOYEE";
}

/** Can open the "My Tasks" board (anyone a task can be assigned to). */
export function hasTaskBoard(user: MaybeUser): boolean {
  return isEmployee(user) || isOrganizationAdmin(user);
}

/** The organization owner (approves content, manages admins). */
export function isOrganizationOwner(
  user: Pick<User, "role" | "isOwner"> | null | undefined
): boolean {
  return isOrganizationAdmin(user) && user?.isOwner === true;
}

/** Only verified organizations can make events public. */
export function canPublishEvents(
  user: Pick<User, "organizationVerificationStatus"> | null | undefined
): boolean {
  return user?.organizationVerificationStatus === "VERIFIED";
}

/** Where a signed-in user lands by default. */
export function homePathFor(user: MaybeUser): string {
  if (isSuperAdmin(user)) return "/platform";
  if (isOrganizationAdmin(user)) return "/admin";
  if (isEmployee(user)) return "/employee";
  return "/";
}

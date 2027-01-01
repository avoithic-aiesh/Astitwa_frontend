
"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "./AuthContext";
import LoadingState from "@/components/common/LoadingState";
import { homePathFor } from "@/lib/roles";
import type { UserRole } from "@/lib/types";

type Props = {
  children: ReactNode;
  roles?: UserRole[];
};

// The organization admin dashboard. The platform console passes ["SUPER_ADMIN"].
const DEFAULT_ALLOWED_ROLES: UserRole[] = ["ADMIN"];

export default function AdminGuard({
  children,
  roles = DEFAULT_ALLOWED_ROLES,
}: Props) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const hasPermission = user ? roles.includes(user.role) : false;

  useEffect(() => {
    if (loading) return;

    if (!user || user.status !== "ACTIVE") {
      router.replace("/login");
      return;
    }

    // Signed in without access here: send them to their own area.
    if (!hasPermission) {
      router.replace(homePathFor(user));
    }
  }, [user, loading, hasPermission, router]);

  if (loading) {
    return <LoadingState />;
  }

  if (!user || user.status !== "ACTIVE" || !hasPermission) {
    return null;
  }

  return <>{children}</>;
}

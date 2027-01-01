"use client";

import type { ReactNode } from "react";

import AdminGuard from "@/components/auth/AdminGuard";
import WorkspaceHeader from "@/components/employee/WorkspaceHeader";

// The staff task workspace: employees, and admins for tasks assigned to them.
// The API enforces the same rule.
export default function EmployeeLayout({ children }: { children: ReactNode }) {
  return (
    <AdminGuard roles={["EMPLOYEE", "ADMIN"]}>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <WorkspaceHeader />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </AdminGuard>
  );
}

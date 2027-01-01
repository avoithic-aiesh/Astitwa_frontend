"use client";

import type { ReactNode } from "react";

import AdminGuard from "@/components/auth/AdminGuard";
import PlatformHeader from "@/components/platform/PlatformHeader";

// Every /platform route is for SUPER_ADMIN only; the API enforces the same rule.
export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <AdminGuard roles={["SUPER_ADMIN"]}>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <PlatformHeader />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </AdminGuard>
  );
}

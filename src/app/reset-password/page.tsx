import type { Metadata } from "next";

import AuthLayout from "@/components/auth/AuthLayout";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

// The reset link carries a secret, so this page is never indexed and never
// sends the full address to other sites.
export const metadata: Metadata = {
  title: "Reset password | Eventra",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <ResetPasswordForm />
    </AuthLayout>
  );
}

import type { Metadata } from "next";

import AuthLayout from "@/Components/auth/AuthLayout";
import SignupForm from "@/Components/auth/SignupForm";

export const metadata: Metadata = { title: "Sign up | Eventra" };

export default function SignupPage() {
  return (
    <AuthLayout>
      <SignupForm />
    </AuthLayout>
  );
}

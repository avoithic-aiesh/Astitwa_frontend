import type { Metadata } from "next";

import AuthLayout from "@/Components/auth/AuthLayout";
import LoginForm from "@/Components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in | Eventra" };

export default function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}

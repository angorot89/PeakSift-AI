import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginNotice } from "@/components/auth/login-notice";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthCard page="login">
      {/* useSearchParams needs a Suspense boundary for static rendering. */}
      <Suspense>
        <LoginNotice />
      </Suspense>
      <LoginForm />
    </AuthCard>
  );
}

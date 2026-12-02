import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { Suspense } from "react";
import { AccountDeletedNotice } from "@/components/auth/account-deleted-notice";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Welcome back"
      description="Log in to your PeakSift account."
      footer={
        <>
          New to PeakSift?{" "}
          <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {/* useSearchParams needs a Suspense boundary for static rendering. */}
      <Suspense>
        <AccountDeletedNotice />
      </Suspense>
      <LoginForm />
    </AuthCard>
  );
}

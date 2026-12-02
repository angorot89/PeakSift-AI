import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="Choose a new password"
      description="You'll be signed out everywhere, then you can log in with the new password."
      footer={
        <>
          Back to{" "}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            log in
          </Link>
        </>
      }
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}

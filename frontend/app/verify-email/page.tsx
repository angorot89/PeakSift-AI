import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { VerifyEmail } from "@/components/auth/verify-email";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false } };

export default function VerifyEmailPage() {
  return (
    <AuthCard
      title="Confirm your email"
      description="So password reset links always reach you."
      footer={
        <>
          Questions? Read{" "}
          <Link href="/privacy" className="font-medium text-foreground underline-offset-4 hover:underline">
            how PeakSift handles your data
          </Link>
        </>
      }
    >
      <VerifyEmail />
    </AuthCard>
  );
}

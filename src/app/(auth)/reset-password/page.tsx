import type { Metadata } from "next";
import Link from "next/link";

import { AuthHeading } from "@/components/auth/auth-heading";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Choose a new password",
};

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const { user } = await getCurrentUser();

  if (!user) {
    return (
      <>
        <AuthHeading
          eyebrow="Password reset"
          title="That link has expired."
          description="Password reset links only work once and expire quickly. Request a fresh one below."
        />
        <div className="space-y-4">
          <Link
            href="/forgot-password"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-primary px-5 text-base font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover"
          >
            Request a new link
          </Link>
          <Link
            href="/login"
            className="inline-flex w-full justify-center text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <AuthHeading
        eyebrow="Almost there"
        title="Choose a new password."
        description="Make it something you’ll remember. At least 8 characters."
      />
      <ResetPasswordForm />
    </>
  );
}

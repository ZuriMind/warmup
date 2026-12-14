import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthHeading } from "@/components/auth/auth-heading";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Reset your password",
};

export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage() {
  const { user } = await getCurrentUser();
  if (user) redirect("/lists");

  return (
    <>
      <AuthHeading
        eyebrow="Password reset"
        title="Let’s get you back in."
        description="Enter the email on your account and we’ll send a reset link."
      />
      <ForgotPasswordForm />
    </>
  );
}

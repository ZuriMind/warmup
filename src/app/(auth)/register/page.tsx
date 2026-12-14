import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthHeading } from "@/components/auth/auth-heading";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Create an account",
};

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const { user } = await getCurrentUser();
  if (user) redirect("/lists");

  return (
    <>
      <AuthHeading
        eyebrow="Get started"
        title="A quieter place for your to-dos."
        description="Create an account and start with one list. You can add the rest later."
      />
      <RegisterForm />
    </>
  );
}

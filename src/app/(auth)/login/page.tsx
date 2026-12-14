import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthHeading } from "@/components/auth/auth-heading";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sign in",
};

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { user } = await getCurrentUser();
  if (user) redirect("/lists");

  const params = await searchParams;

  return (
    <>
      <AuthHeading
        eyebrow="Welcome back"
        title="Pick up where you left off."
        description="Sign in to see your lists and keep the day moving."
      />
      {params.error ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-warning/30 bg-warning-soft px-3.5 py-3 text-sm text-warning"
        >
          {params.error}
        </p>
      ) : null}
      <LoginForm next={params.next} />
    </>
  );
}

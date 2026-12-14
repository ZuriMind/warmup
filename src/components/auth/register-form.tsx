"use client";

import Link from "next/link";
import { useActionState } from "react";

import { register, type AuthState } from "@/app/(auth)/actions";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

const initialState: AuthState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(register, initialState);
  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;
  const confirmError = state.fieldErrors?.confirmPassword;

  if (state.success) {
    return (
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <p className="text-sm leading-6 text-foreground">{state.success}</p>
        <Link
          href="/login"
          className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-primary px-5 text-base font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.error ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
        >
          {state.error}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          autoFocus
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "email-error" : undefined}
        />
        <FieldError id="email-error" errors={emailError} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          required
          minLength={8}
          invalid={Boolean(passwordError)}
          describedBy={passwordError ? "password-error" : "password-help"}
        />
        {!passwordError ? (
          <p id="password-help" className="text-xs text-muted-foreground">
            Use at least 8 characters. A phrase works well.
          </p>
        ) : null}
        <FieldError id="password-error" errors={passwordError} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Repeat your password"
          required
          minLength={8}
          invalid={Boolean(confirmError)}
          describedBy={confirmError ? "confirm-error" : undefined}
        />
        <FieldError id="confirm-error" errors={confirmError} />
      </div>

      <Button type="submit" className="w-full" size="lg" loading={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>

      <p className="pt-1 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}

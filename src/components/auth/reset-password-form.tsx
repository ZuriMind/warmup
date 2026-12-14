"use client";

import Link from "next/link";
import { useActionState } from "react";

import { updatePassword, type AuthState } from "@/app/(auth)/actions";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { FieldError, Label } from "@/components/ui/input";

const initialState: AuthState = {};

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(
    updatePassword,
    initialState,
  );
  const passwordError = state.fieldErrors?.password;
  const confirmError = state.fieldErrors?.confirmPassword;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.error ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
        >
          {state.error}{" "}
          <Link href="/forgot-password" className="font-medium underline">
            Request a new link
          </Link>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          required
          minLength={8}
          invalid={Boolean(passwordError)}
          describedBy={passwordError ? "password-error" : undefined}
        />
        <FieldError id="password-error" errors={passwordError} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Repeat your new password"
          required
          minLength={8}
          invalid={Boolean(confirmError)}
          describedBy={confirmError ? "confirm-error" : undefined}
        />
        <FieldError id="confirm-error" errors={confirmError} />
      </div>

      <Button type="submit" className="w-full" size="lg" loading={pending}>
        {pending ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}

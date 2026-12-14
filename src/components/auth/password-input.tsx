"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

export function PasswordInput({
  className,
  id,
  name,
  autoComplete,
  required,
  minLength,
  placeholder,
  invalid,
  describedBy,
}: {
  className?: string;
  id: string;
  name: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(
          "flex h-11 w-full rounded-xl border border-border bg-card px-3.5 py-2 pr-11 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
          invalid && "border-danger focus-visible:border-danger",
          className,
        )}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {visible ? (
          <EyeOff aria-hidden className="h-4 w-4" />
        ) : (
          <Eye aria-hidden className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}

export function AuthPendingHint({
  pending,
  children,
}: {
  pending: boolean;
  children: React.ReactNode;
}) {
  if (!pending) return null;
  return (
    <p
      className="flex items-center gap-2 text-xs text-muted-foreground"
      aria-live="polite"
    >
      <Loader2 aria-hidden className="h-3 w-3 animate-spin" />
      {children}
    </p>
  );
}

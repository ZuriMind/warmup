"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-danger">
        Something broke
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        That didn&apos;t go to plan.
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Try again. If it keeps happening, sign out and back in.
      </p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}

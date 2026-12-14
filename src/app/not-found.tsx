import Link from "next/link";

import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
      <Logo />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          404
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          This page isn&apos;t on any list.
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          It may have been deleted, or the link may be wrong.
        </p>
      </div>
      <Link
        href="/lists"
        className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover"
      >
        Back to my lists
      </Link>
    </div>
  );
}

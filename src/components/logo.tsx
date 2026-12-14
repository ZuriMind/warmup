import Link from "next/link";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({
  className,
  href = "/lists",
  compact = false,
}: {
  className?: string;
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg text-foreground",
        className,
      )}
      aria-label="Tally home"
    >
      <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-primary text-primary-foreground shadow-sm">
        <Check aria-hidden className="h-4.5 w-4.5" strokeWidth={3} />
      </span>
      {!compact && (
        <span className="text-lg font-semibold tracking-tight">Tally</span>
      )}
    </Link>
  );
}

import Link from "next/link";

import { clearCompleted } from "@/app/(app)/lists/actions";
import { cn } from "@/lib/utils";

export type ItemFilter = "all" | "open" | "done";

export function ListFilters({
  listId,
  filter,
  openCount,
  doneCount,
}: {
  listId: string;
  filter: ItemFilter;
  openCount: number;
  doneCount: number;
}) {
  const options: { value: ItemFilter; label: string; count: number }[] = [
    { value: "all", label: "All", count: openCount + doneCount },
    { value: "open", label: "Open", count: openCount },
    { value: "done", label: "Done", count: doneCount },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav
        aria-label="Filter items"
        className="inline-flex rounded-xl border border-border bg-card p-1"
      >
        {options.map((option) => {
          const active = filter === option.value;
          const href =
            option.value === "all"
              ? `/lists/${listId}`
              : `/lists/${listId}?filter=${option.value}`;

          return (
            <Link
              key={option.value}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {option.label}
              <span
                className={cn(
                  "rounded-md px-1 text-[11px] tabular-nums",
                  active ? "bg-primary/10" : "bg-muted",
                )}
              >
                {option.count}
              </span>
            </Link>
          );
        })}
      </nav>

      {doneCount > 0 ? (
        <form action={clearCompleted.bind(null, listId)}>
          <button
            type="submit"
            className="rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-danger hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear completed
          </button>
        </form>
      ) : null}
    </div>
  );
}

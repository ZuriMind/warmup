import Link from "next/link";
import { ArrowUpRight, CheckCircle2, ListTodo, Users } from "lucide-react";

import type { ListOverview } from "@/lib/types";
import { cn } from "@/lib/utils";

function progress(itemCount: number, openCount: number) {
  if (itemCount === 0) return 0;
  return Math.round(((itemCount - openCount) / itemCount) * 100);
}

export function ListCard({
  list,
  isOwner,
}: {
  list: ListOverview;
  isOwner: boolean;
}) {
  const doneCount = list.item_count - list.open_item_count;
  const isComplete = list.item_count > 0 && list.open_item_count === 0;
  const percent = progress(list.item_count, list.open_item_count);

  return (
    <Link
      href={`/lists/${list.id}`}
      className="group relative flex min-h-40 flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(23,32,26,0.04)] transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_10px_30px_-18px_rgba(19,107,77,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl",
              isComplete
                ? "bg-accent text-accent-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {isComplete ? (
              <CheckCircle2 aria-hidden className="h-5 w-5" />
            ) : (
              <ListTodo aria-hidden className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold leading-6 text-card-foreground">
              {list.name}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              {isOwner ? (
                "Private to you"
              ) : (
                <>
                  <Users aria-hidden className="h-3 w-3" />
                  Shared with you
                </>
              )}
            </p>
          </div>
        </div>
        <ArrowUpRight
          aria-hidden
          className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
        />
      </div>

      <div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-2xl font-semibold tracking-tight text-card-foreground">
              {list.open_item_count}
            </p>
            <p className="text-xs text-muted-foreground">
              {list.open_item_count === 1 ? "open item" : "open items"}
            </p>
          </div>
          <p className="text-xs tabular-nums text-muted-foreground">
            {list.item_count === 0
              ? "Empty list"
              : `${doneCount}/${list.item_count} done`}
          </p>
        </div>
        <div
          className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label={`${list.name} progress`}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </Link>
  );
}

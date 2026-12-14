import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Users } from "lucide-react";
import { z } from "zod";

import { AddItemForm } from "@/components/items/add-item-form";
import { ItemsView } from "@/components/items/items-view";
import { ListActions } from "@/components/lists/list-actions";
import { ListFilters, type ItemFilter } from "@/components/lists/list-filters";
import { requireUser } from "@/lib/auth";
import { getItems, getListById, getListShares } from "@/lib/data";
import { sortItems } from "@/lib/items";

export const dynamic = "force-dynamic";

export default async function ListDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ listId: string }>;
  searchParams: Promise<{ filter?: string }>;
}) {
  const { listId } = await params;

  if (!z.string().uuid().safeParse(listId).success) {
    notFound();
  }

  const { supabase, user } = await requireUser();
  const list = await getListById(supabase, listId);

  if (!list) {
    notFound();
  }

  const isOwner = list.owner_id === user.id;
  const [rawItems, shares] = await Promise.all([
    getItems(supabase, listId),
    isOwner ? getListShares(supabase, listId) : Promise.resolve([]),
  ]);

  const items = sortItems(rawItems);
  const openCount = items.filter((item) => !item.is_done).length;
  const doneCount = items.length - openCount;
  const percent =
    items.length === 0 ? 0 : Math.round((doneCount / items.length) * 100);

  const paramsValue = await searchParams;
  const requestedFilter = paramsValue.filter;
  const filter: ItemFilter =
    requestedFilter === "open" || requestedFilter === "done"
      ? requestedFilter
      : "all";

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <Link
          href="/lists"
          className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          All lists
        </Link>
      </div>

      <header className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">
                {list.name}
              </h1>
              {!isOwner ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-foreground">
                  <Users aria-hidden className="h-3 w-3" />
                  Shared with you
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {items.length === 0
                ? "No items yet. Add the first one below."
                : `${openCount} open ${openCount === 1 ? "item" : "items"} of ${items.length}`}
            </p>
          </div>
          {isOwner ? (
            <ListActions
              listId={list.id}
              listName={list.name}
              shares={shares.map((share) => ({ email: share.email }))}
            />
          ) : null}
        </div>

        <div
          className="h-1.5 overflow-hidden rounded-full bg-muted"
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
      </header>

      {!isOwner ? (
        <p className="rounded-xl border border-border bg-accent/50 px-3.5 py-3 text-sm leading-6 text-accent-foreground">
          You&apos;re working on a list shared by someone else. Changes are
          visible to everyone with access.
        </p>
      ) : null}

      <AddItemForm listId={list.id} />

      <ListFilters
        listId={list.id}
        filter={filter}
        openCount={openCount}
        doneCount={doneCount}
      />

      <ItemsView listId={list.id} items={items} filter={filter} />
    </div>
  );
}

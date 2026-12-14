import type { Metadata } from "next";
import { FolderOpen, ListChecks } from "lucide-react";

import { CreateListForm } from "@/components/lists/create-list-form";
import { ListCard } from "@/components/lists/list-card";
import { requireUser } from "@/lib/auth";
import { getListOverviews } from "@/lib/data";
import { firstName } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My lists",
};

export const dynamic = "force-dynamic";

export default async function ListsPage() {
  const { supabase, user } = await requireUser();
  const lists = await getListOverviews(supabase);

  const openTotal = lists.reduce((sum, list) => sum + list.open_item_count, 0);
  const sharedCount = lists.filter((list) => list.owner_id !== user.id).length;
  const dateLabel = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            {dateLabel}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Hi {firstName(user.email)}.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            {lists.length === 0
              ? "One list is a good place to start. Keep it small and useful."
              : openTotal === 0
                ? "Everything is checked off. Enjoy the quiet."
                : `${openTotal} open ${openTotal === 1 ? "item" : "items"} across ${lists.length} ${lists.length === 1 ? "list" : "lists"}.`}
          </p>
        </div>
        {sharedCount > 0 ? (
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <FolderOpen aria-hidden className="h-3.5 w-3.5" />
            {sharedCount} shared with you
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <ListChecks aria-hidden className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-medium">New list</h2>
        </div>
        <CreateListForm />
      </section>

      {lists.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <FolderOpen aria-hidden className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">
            Your first list goes here
          </h2>
          <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
            Try “Today”, “Groceries” or the name of a project. You can rename it
            any time.
          </p>
        </section>
      ) : (
        <section aria-labelledby="lists-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="lists-heading" className="text-sm font-medium">
              All lists
            </h2>
            <span className="text-xs text-muted-foreground">
              {lists.length} {lists.length === 1 ? "list" : "lists"}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lists.map((list) => (
              <ListCard
                key={list.id}
                list={list}
                isOwner={list.owner_id === user.id}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import type { Database } from "@/lib/supabase/database.types";

export type Item = Database["public"]["Tables"]["items"]["Row"];

/**
 * Open items keep their manual order. Done items drop to the bottom and are
 * ordered by completion time so recently finished work stays visible.
 */
export function sortItems(items: Item[]): Item[] {
  return [...items].sort((a, b) => {
    if (a.is_done !== b.is_done) return a.is_done ? 1 : -1;

    if (!a.is_done) {
      return (
        a.position - b.position || a.created_at.localeCompare(b.created_at)
      );
    }

    const aCompleted = a.completed_at ?? "";
    const bCompleted = b.completed_at ?? "";
    return bCompleted.localeCompare(aCompleted) || a.position - b.position;
  });
}

export function splitItems(items: Item[]) {
  const sorted = sortItems(items);
  return {
    open: sorted.filter((item) => !item.is_done),
    done: sorted.filter((item) => item.is_done),
  };
}

export function openItemCount(items: Item[]) {
  return items.reduce((count, item) => count + (item.is_done ? 0 : 1), 0);
}

export function filterItems(
  items: Item[],
  filter: "all" | "open" | "done" | undefined,
) {
  if (filter === "open") return items.filter((item) => !item.is_done);
  if (filter === "done") return items.filter((item) => item.is_done);
  return items;
}

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";
import type { ItemRow, ListOverview, ListRow } from "@/lib/types";

export type Client = SupabaseClient<Database>;

export async function getListOverviews(supabase: Client) {
  const { data, error } = await supabase
    .from("list_overviews")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map((list) => ({
    ...list,
    item_count: list.item_count ?? 0,
    open_item_count: list.open_item_count ?? 0,
  })) as ListOverview[];
}

export async function getListById(supabase: Client, listId: string) {
  const { data, error } = await supabase
    .from("lists")
    .select("id, owner_id, name, created_at, updated_at")
    .eq("id", listId)
    .maybeSingle();

  if (error) throw error;
  return data as ListRow | null;
}

export async function getItems(supabase: Client, listId: string) {
  const { data, error } = await supabase
    .from("items")
    .select("*")
    .eq("list_id", listId);

  if (error) throw error;
  return (data ?? []) as ItemRow[];
}

export async function getListShares(supabase: Client, listId: string) {
  const { data, error } = await supabase
    .from("list_shares")
    .select("email, created_at")
    .eq("list_id", listId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

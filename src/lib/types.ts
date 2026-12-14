import type { Database } from "@/lib/supabase/database.types";

export type ItemRow = Database["public"]["Tables"]["items"]["Row"];
export type ListRow = Database["public"]["Tables"]["lists"]["Row"];
export type ListShareRow = Database["public"]["Tables"]["list_shares"]["Row"];
export type ListOverview = Omit<
  Database["public"]["Views"]["list_overviews"]["Row"],
  "item_count" | "open_item_count"
> & {
  item_count: number;
  open_item_count: number;
};

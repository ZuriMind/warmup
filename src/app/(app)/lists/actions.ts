"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import type { Client } from "@/lib/data";
import {
  dueDateSchema,
  itemBodySchema,
  listNameSchema,
  shareEmailSchema,
} from "@/lib/validations";
import { normalizeEmail } from "@/lib/utils";

export type ActionResult = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

const uuidSchema = z.string().uuid();

function flatten(error: z.ZodError) {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
  }

  return fieldErrors;
}

async function findAccessibleList(
  supabase: Client,
  listId: string,
  ownerOnly = false,
  userId?: string,
) {
  const { data, error } = await supabase
    .from("lists")
    .select("id, owner_id, name")
    .eq("id", listId)
    .maybeSingle();

  if (error || !data) return null;
  if (ownerOnly && data.owner_id !== userId) return null;
  return data;
}

export async function createList(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { supabase, user } = await requireUser();
  const parsed = z
    .object({ name: listNameSchema })
    .safeParse({ name: formData.get("name") });

  if (!parsed.success) {
    return { fieldErrors: flatten(parsed.error) };
  }

  const { data, error } = await supabase
    .from("lists")
    .insert({ owner_id: user.id, name: parsed.data.name })
    .select("id")
    .single();

  if (error || !data) {
    console.error("createList failed", error);
    return { error: "Couldn’t create that list. Please try again." };
  }

  revalidatePath("/lists");
  redirect(`/lists/${data.id}`);
}

export async function renameList(
  listId: string,
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { supabase, user } = await requireUser();

  if (!uuidSchema.safeParse(listId).success) {
    return { error: "That list could not be found." };
  }

  const parsed = z
    .object({ name: listNameSchema })
    .safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { fieldErrors: flatten(parsed.error) };
  }

  const list = await findAccessibleList(supabase, listId, true, user.id);
  if (!list) return { error: "That list could not be found." };

  const { error } = await supabase
    .from("lists")
    .update({ name: parsed.data.name })
    .eq("id", listId)
    .eq("owner_id", user.id);

  if (error) {
    console.error("renameList failed", error);
    return { error: "Couldn’t rename that list. Please try again." };
  }

  revalidatePath("/lists");
  revalidatePath(`/lists/${listId}`);
  return { success: "List renamed." };
}

export async function deleteList(listId: string) {
  const { supabase, user } = await requireUser();

  if (!uuidSchema.safeParse(listId).success) {
    redirect("/lists");
  }

  const { error } = await supabase
    .from("lists")
    .delete()
    .eq("id", listId)
    .eq("owner_id", user.id);

  if (error) {
    console.error("deleteList failed", error);
  }

  revalidatePath("/lists");
  redirect("/lists");
}

export async function addItem(
  listId: string,
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { supabase } = await requireUser();

  if (!uuidSchema.safeParse(listId).success) {
    return { error: "That list could not be found." };
  }

  const list = await findAccessibleList(supabase, listId);
  if (!list) return { error: "That list could not be found." };

  const parsed = z
    .object({
      body: itemBodySchema,
      dueDate: dueDateSchema,
    })
    .safeParse({
      body: formData.get("body"),
      dueDate: formData.get("dueDate") ?? "",
    });

  if (!parsed.success) {
    return { fieldErrors: flatten(parsed.error) };
  }

  const { data: lastItem } = await supabase
    .from("items")
    .select("position")
    .eq("list_id", listId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("items").insert({
    list_id: listId,
    body: parsed.data.body,
    due_date: parsed.data.dueDate,
    position: (lastItem?.position ?? -1) + 1,
  });

  if (error) {
    console.error("addItem failed", error);
    return { error: "Couldn’t add that item. Please try again." };
  }

  revalidatePath("/lists");
  revalidatePath(`/lists/${listId}`);
  return { success: "Item added." };
}

export async function editItem(
  listId: string,
  itemId: string,
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { supabase } = await requireUser();

  if (
    !uuidSchema.safeParse(listId).success ||
    !uuidSchema.safeParse(itemId).success
  ) {
    return { error: "That item could not be found." };
  }

  const list = await findAccessibleList(supabase, listId);
  if (!list) return { error: "That list could not be found." };

  const parsed = z
    .object({
      body: itemBodySchema,
      dueDate: dueDateSchema,
    })
    .safeParse({
      body: formData.get("body"),
      dueDate: formData.get("dueDate") ?? "",
    });

  if (!parsed.success) {
    return { fieldErrors: flatten(parsed.error) };
  }

  const { error } = await supabase
    .from("items")
    .update({
      body: parsed.data.body,
      due_date: parsed.data.dueDate,
    })
    .eq("id", itemId)
    .eq("list_id", listId);

  if (error) {
    console.error("editItem failed", error);
    return { error: "Couldn’t save that item. Please try again." };
  }

  revalidatePath("/lists");
  revalidatePath(`/lists/${listId}`);
  return { success: "Item updated." };
}

export async function toggleItem(
  listId: string,
  itemId: string,
  nextDone: boolean,
) {
  const { supabase } = await requireUser();

  if (
    !uuidSchema.safeParse(listId).success ||
    !uuidSchema.safeParse(itemId).success
  ) {
    return;
  }

  const { error } = await supabase
    .from("items")
    .update({
      is_done: nextDone,
      completed_at: nextDone ? new Date().toISOString() : null,
    })
    .eq("id", itemId)
    .eq("list_id", listId);

  if (error) {
    console.error("toggleItem failed", error);
    return;
  }

  revalidatePath("/lists");
  revalidatePath(`/lists/${listId}`);
}

export async function deleteItem(listId: string, itemId: string) {
  const { supabase } = await requireUser();

  if (
    !uuidSchema.safeParse(listId).success ||
    !uuidSchema.safeParse(itemId).success
  ) {
    return;
  }

  const { error } = await supabase
    .from("items")
    .delete()
    .eq("id", itemId)
    .eq("list_id", listId);

  if (error) {
    console.error("deleteItem failed", error);
    return;
  }

  revalidatePath("/lists");
  revalidatePath(`/lists/${listId}`);
}

export async function clearCompleted(listId: string) {
  const { supabase } = await requireUser();

  if (!uuidSchema.safeParse(listId).success) {
    return;
  }

  const { error } = await supabase
    .from("items")
    .delete()
    .eq("list_id", listId)
    .eq("is_done", true);

  if (error) {
    console.error("clearCompleted failed", error);
    return;
  }

  revalidatePath("/lists");
  revalidatePath(`/lists/${listId}`);
}

const reorderSchema = z
  .array(z.string().uuid())
  .min(1)
  .max(1000)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Duplicate items are not allowed.",
  });

export async function reorderItems(listId: string, itemIds: string[]) {
  const { supabase } = await requireUser();

  if (!uuidSchema.safeParse(listId).success) return;
  const parsed = reorderSchema.safeParse(itemIds);
  if (!parsed.success) return;

  const { error } = await supabase.rpc("reorder_items", {
    p_list_id: listId,
    p_item_ids: parsed.data,
  });

  if (error) {
    console.error("reorderItems failed", error);
    return;
  }

  revalidatePath(`/lists/${listId}`);
}

export async function shareList(
  listId: string,
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const { supabase, user } = await requireUser();

  if (!uuidSchema.safeParse(listId).success) {
    return { error: "That list could not be found." };
  }

  const parsed = z
    .object({ email: shareEmailSchema })
    .safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { fieldErrors: flatten(parsed.error) };
  }

  const list = await findAccessibleList(supabase, listId, true, user.id);
  if (!list) return { error: "That list could not be found." };

  const email = normalizeEmail(parsed.data.email);

  if (user.email && normalizeEmail(user.email) === email) {
    return {
      error: "That’s your own email. Share with someone else instead.",
    };
  }

  const { error } = await supabase.from("list_shares").insert({
    list_id: listId,
    email,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "That list is already shared with this email." };
    }
    console.error("shareList failed", error);
    return { error: "Couldn’t share that list. Please try again." };
  }

  revalidatePath(`/lists/${listId}`);
  return { success: `Shared with ${email}.` };
}

export async function removeShare(listId: string, email: string) {
  const { supabase, user } = await requireUser();

  if (!uuidSchema.safeParse(listId).success) return;

  const list = await findAccessibleList(supabase, listId, true, user.id);
  if (!list) return;

  const { error } = await supabase
    .from("list_shares")
    .delete()
    .eq("list_id", listId)
    .eq("email", normalizeEmail(email));

  if (error) {
    console.error("removeShare failed", error);
    return;
  }

  revalidatePath(`/lists/${listId}`);
}

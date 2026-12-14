import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AppUser = {
  id: string;
  email: string | null;
};

async function readUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    return { supabase, user: null };
  }

  const claims = data.claims as { sub: string; email?: string };
  return {
    supabase,
    user: { id: claims.sub, email: claims.email ?? null } satisfies AppUser,
  };
}

export async function getCurrentUser() {
  const { supabase, user } = await readUser();
  return { supabase, user };
}

export async function requireUser() {
  const { supabase, user } = await readUser();

  if (!user) {
    redirect("/login");
  }

  return { supabase, user };
}

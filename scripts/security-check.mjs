import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const demoEmail = (process.env.DEMO_EMAIL ?? "demo@zurimind.dev").toLowerCase();
const demoPassword = process.env.DEMO_PASSWORD ?? "ZuriDemo!2026";
const partnerEmail = (
  process.env.DEMO_PARTNER_EMAIL ?? "friend@zurimind.dev"
).toLowerCase();
const partnerPassword = process.env.DEMO_PARTNER_PASSWORD ?? "ZuriFriend!2026";

if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and the publishable key first.");
  process.exit(1);
}

let failures = 0;

function check(name, condition, detail = "") {
  if (condition) {
    console.log(`PASS  ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function signIn(label, email, password) {
  const client = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(`${label} sign-in failed: ${error.message}`);
  console.log(`Signed in as ${label} (${data.user.id})`);
  return client;
}

async function main() {
  const anon = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const demo = await signIn("demo", demoEmail, demoPassword);
  const friend = await signIn("friend", partnerEmail, partnerPassword);

  const { data: anonLists, error: anonError } = await anon
    .from("lists")
    .select("id");
  check(
    "anonymous users cannot read lists",
    Boolean(anonError) || (anonLists ?? []).length === 0,
    anonError?.message,
  );
  const { data: anonView, error: anonViewError } = await anon
    .from("list_overviews")
    .select("id");
  check(
    "anonymous users cannot read the overview view",
    Boolean(anonViewError) || (anonView ?? []).length === 0,
    anonViewError?.message,
  );
  const { data: anonItems, error: anonItemsError } = await anon
    .from("items")
    .select("id");
  check(
    "anonymous users cannot read items",
    Boolean(anonItemsError) || (anonItems ?? []).length === 0,
    anonItemsError?.message,
  );

  const { data: demoLists } = await demo.from("lists").select("id, name");
  const launch = demoLists?.find((list) => list.name === "Launch week");
  check("demo user can see their own lists", Boolean(launch));

  if (!launch) throw new Error("Seed data is missing; run npm run seed:demo");

  const { data: demoItems } = await demo
    .from("items")
    .select("id, body, position, is_done")
    .eq("list_id", launch.id)
    .order("position");
  check("demo user can see their own items", (demoItems ?? []).length > 0);

  const { data: friendRead } = await friend
    .from("lists")
    .select("id, name")
    .eq("id", launch.id);
  check(
    "a different user cannot read another user's list",
    (friendRead ?? []).length === 0,
  );

  const { data: friendItems } = await friend
    .from("items")
    .select("id")
    .eq("list_id", launch.id);
  check(
    "a different user cannot read another user's items",
    (friendItems ?? []).length === 0,
  );

  const { error: friendInsertError } = await friend.from("items").insert({
    list_id: launch.id,
    body: "unauthorized item",
  });
  check(
    "a different user cannot insert into another user's list",
    Boolean(friendInsertError),
    friendInsertError?.message,
  );

  const { error: friendUpdateError } = await friend
    .from("lists")
    .update({ name: "hijacked" })
    .eq("id", launch.id);
  const { data: unchanged } = await demo
    .from("lists")
    .select("name")
    .eq("id", launch.id)
    .maybeSingle();
  check(
    "a different user cannot rename another user's list",
    !friendUpdateError && unchanged?.name === "Launch week",
  );

  const { error: friendShareError } = await friend.from("list_shares").insert({
    list_id: launch.id,
    email: "attacker@example.com",
  });
  check(
    "a non-owner cannot share another user's list",
    Boolean(friendShareError),
  );

  const { data: demoShared } = await demo
    .from("list_overviews")
    .select("id, name, owner_id")
    .order("name");
  const offsite = demoShared?.find((list) => list.name === "Team offsite");
  check("a recipient can see a list shared with them", Boolean(offsite));
  check(
    "shared lists are marked as owned by someone else",
    Boolean(offsite && offsite.owner_id),
  );

  if (offsite) {
    const sharedBody = `shared access check ${Date.now()}`;
    const { data: sharedItem, error: sharedInsertError } = await demo
      .from("items")
      .insert({ list_id: offsite.id, body: sharedBody })
      .select("id")
      .single();
    check(
      "a shared recipient can add an item",
      !sharedInsertError && Boolean(sharedItem),
      sharedInsertError?.message,
    );

    if (sharedItem) {
      const { error: sharedUpdateError } = await demo
        .from("items")
        .update({ is_done: true })
        .eq("id", sharedItem.id);
      check("a shared recipient can complete an item", !sharedUpdateError);

      const { error: sharedDeleteError } = await demo
        .from("items")
        .delete()
        .eq("id", sharedItem.id);
      check("a shared recipient can delete an item", !sharedDeleteError);
    }

    const { error: renameSharedError } = await demo
      .from("lists")
      .update({ name: "recipient rename" })
      .eq("id", offsite.id);
    const { data: offsiteCheck } = await friend
      .from("lists")
      .select("name")
      .eq("id", offsite.id)
      .maybeSingle();
    check(
      "a shared recipient cannot rename the shared list",
      offsiteCheck?.name === "Team offsite",
      renameSharedError?.message,
    );

    await demo.from("lists").delete().eq("id", offsite.id);
    const { data: offsiteAfterDelete } = await friend
      .from("lists")
      .select("id")
      .eq("id", offsite.id)
      .maybeSingle();
    check(
      "a shared recipient cannot delete the shared list",
      Boolean(offsiteAfterDelete),
    );
  }

  const openItems = (demoItems ?? []).filter((item) => !item.is_done);
  if (openItems.length >= 2) {
    const original = openItems.map((item) => item.id);
    const reversed = [...original].reverse();
    const { error: reorderError } = await demo.rpc("reorder_items", {
      p_list_id: launch.id,
      p_item_ids: reversed,
    });
    const { data: reordered } = await demo
      .from("items")
      .select("id, position")
      .in("id", original)
      .order("position");
    check(
      "reordering persists for the list owner",
      !reorderError &&
        (reordered ?? []).map((item) => item.id).join(",") ===
          reversed.join(","),
      reorderError?.message,
    );

    await demo.rpc("reorder_items", {
      p_list_id: launch.id,
      p_item_ids: original,
    });
  }

  console.log("");
  if (failures > 0) {
    console.error(`${failures} security check(s) failed.`);
    process.exit(1);
  }
  console.log("All row-level security checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

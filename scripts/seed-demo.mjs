import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const demoEmail = (process.env.DEMO_EMAIL ?? "demo@zurimind.dev").toLowerCase();
const demoPassword = process.env.DEMO_PASSWORD ?? "ZuriDemo!2026";
const partnerEmail = (
  process.env.DEMO_PARTNER_EMAIL ?? "friend@zurimind.dev"
).toLowerCase();
const partnerPassword = process.env.DEMO_PARTNER_PASSWORD ?? "ZuriFriend!2026";

if (!url || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Add them to .env.local first.",
  );
  process.exit(1);
}

const admin = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function isoDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function isoTime(offsetHours = 0) {
  return new Date(Date.now() + offsetHours * 60 * 60 * 1000).toISOString();
}

async function findUserByEmail(email) {
  const { data, error } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (error) throw error;
  return data.users.find(
    (user) => user.email?.toLowerCase() === email.toLowerCase(),
  );
}

async function ensureUser(email, password, metadata) {
  const existing = await findUserByEmail(email);

  if (existing) {
    const { data, error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: metadata,
    });
    if (error) throw error;
    return data.user;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (error) throw error;
  return data.user;
}

async function ensureList(ownerId, name) {
  const { data: existing, error: findError } = await admin
    .from("lists")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("name", name)
    .maybeSingle();

  if (findError) throw findError;
  if (existing) return existing.id;

  const { data, error } = await admin
    .from("lists")
    .insert({ owner_id: ownerId, name })
    .select("id")
    .single();

  if (error) throw error;
  return data.id;
}

async function ensureItems(listId, items) {
  const { count, error: countError } = await admin
    .from("items")
    .select("id", { count: "exact", head: true })
    .eq("list_id", listId);

  if (countError) throw countError;
  if (count && count > 0) return;

  const rows = items.map((item, index) => ({
    list_id: listId,
    body: item.body,
    is_done: item.isDone ?? false,
    completed_at: item.isDone ? (item.completedAt ?? isoTime(-2)) : null,
    due_date: item.dueDate ?? null,
    position: index,
  }));

  const { error } = await admin.from("items").insert(rows);
  if (error) throw error;
}

async function ensureShare(listId, email) {
  const { error } = await admin
    .from("list_shares")
    .upsert(
      { list_id: listId, email: email.toLowerCase() },
      { onConflict: "list_id,email", ignoreDuplicates: true },
    );
  if (error) throw error;
}

async function main() {
  console.log(`Seeding demo account ${demoEmail}…`);

  const demo = await ensureUser(demoEmail, demoPassword, {
    display_name: "Demo",
  });
  const partner = await ensureUser(partnerEmail, partnerPassword, {
    display_name: "Friend",
  });

  const launchList = await ensureList(demo.id, "Launch week");
  await ensureItems(launchList, [
    {
      body: "Write the launch email",
      dueDate: isoDate(1),
    },
    {
      body: "Check the mobile layout on a real phone",
      dueDate: isoDate(2),
    },
    {
      body: "Send the warm-up brief",
      dueDate: isoDate(-1),
    },
    {
      body: "Set up the test account",
      isDone: true,
      completedAt: isoTime(-3),
    },
    {
      body: "Pick a project name",
      isDone: true,
      completedAt: isoTime(-26),
    },
  ]);

  const groceriesList = await ensureList(demo.id, "Groceries");
  await ensureItems(groceriesList, [
    { body: "Oat milk" },
    { body: "Lemons" },
    { body: "Coffee beans", isDone: true, completedAt: isoTime(-8) },
  ]);

  const offsiteList = await ensureList(partner.id, "Team offsite");
  await ensureItems(offsiteList, [
    { body: "Book the meeting room", dueDate: isoDate(4) },
    { body: "Pick a date", isDone: true, completedAt: isoTime(-12) },
  ]);
  await ensureShare(offsiteList, demoEmail);

  console.log("");
  console.log("Demo data ready.");
  console.log(`  Primary: ${demoEmail} / ${demoPassword}`);
  console.log(`  Partner: ${partnerEmail} / ${partnerPassword}`);
  console.log(`  Shared list: “Team offsite” (owned by the partner account)`);
}

main().catch((error) => {
  console.error("Seeding failed:", error);
  process.exit(1);
});

const FALLBACK_SITE_URL = "http://localhost:3000";

export function supabaseUrl() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is missing. Copy .env.example to .env.local and add your Supabase project URL.",
    );
  }
  return url;
}

export function supabaseKey() {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing. Copy .env.example to .env.local and add your Supabase publishable (or anon) key.",
    );
  }
  return key;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK_SITE_URL).replace(
    /\/$/,
    "",
  );
}

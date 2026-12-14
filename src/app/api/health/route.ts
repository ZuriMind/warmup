import { supabaseUrl } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

/**
 * Public, data-free liveness check. A scheduled request also keeps free-tier
 * Supabase projects from going idle between judging sessions.
 */
export async function GET() {
  try {
    const response = await fetch(`${supabaseUrl()}/auth/v1/health`, {
      headers: {
        apikey:
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
          "",
      },
      cache: "no-store",
    });

    return Response.json(
      { status: response.ok ? "ok" : "degraded" },
      {
        status: response.ok ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return Response.json(
      { status: "down" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

import { after, NextResponse } from "next/server";
import { runDuePosts } from "@/lib/publisher";

// Called every minute by Supabase pg_cron (see supabase/migrations/0002_cron.sql).
// Answers at once and publishes in the background, so the caller never times out.
export const maxDuration = 300;

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  after(async () => {
    try {
      const summary = await runDuePosts();
      if (summary.picked) console.log("[publish]", summary);
    } catch (e) {
      console.error("[publish] run failed", e);
    }
  });
  return NextResponse.json({ ok: true }, { status: 202 });
}

export const GET = handle;
export const POST = handle;

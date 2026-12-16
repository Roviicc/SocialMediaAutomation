import "server-only";
import { connection } from "next/server";
import { db } from "./db";
import { PUBLIC_ACCOUNT_COLUMNS, type Post, type PublicAccount, type ScheduledPost } from "./types";

export type ScheduleRow = ScheduledPost & {
  posts: Pick<Post, "id" | "title" | "content" | "media"> | null;
  accounts: Pick<PublicAccount, "id" | "platform" | "name" | "avatar_url"> | null;
};

const SCHEDULE_SELECT = "*, posts(id, title, content, media), accounts(id, platform, name, avatar_url)";

function rows<T>(result: { data: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export async function listAccounts(): Promise<PublicAccount[]> {
  await connection();
  return rows(await db().from("accounts").select(PUBLIC_ACCOUNT_COLUMNS).order("platform").order("name"));
}

export async function listPosts(filter: { q?: string; status?: string; tag?: string }): Promise<Post[]> {
  await connection();
  let query = db().from("posts").select("*").order("updated_at", { ascending: false }).limit(200);
  if (filter.status) query = query.eq("status", filter.status);
  else query = query.neq("status", "archived");
  if (filter.tag) query = query.contains("tags", [filter.tag]);
  if (filter.q) {
    const q = filter.q.replace(/[%,()]/g, " ");
    query = query.or(`title.ilike.%${q}%,content.ilike.%${q}%`);
  }
  return rows(await query);
}

export async function scheduleCounts(postIds: string[]): Promise<Record<string, number>> {
  if (!postIds.length) return {};
  const data = rows<{ post_id: string }[]>(
    await db().from("scheduled_posts").select("post_id").in("post_id", postIds).neq("status", "cancelled"),
  );
  const counts: Record<string, number> = {};
  for (const r of data) counts[r.post_id] = (counts[r.post_id] ?? 0) + 1;
  return counts;
}

export async function getPost(id: string): Promise<Post | null> {
  await connection();
  const { data, error } = await db().from("posts").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Post | null;
}

export async function schedulesForPost(postId: string): Promise<ScheduleRow[]> {
  return rows(
    await db().from("scheduled_posts").select(SCHEDULE_SELECT).eq("post_id", postId).order("run_at", { ascending: false }),
  );
}

export async function schedulesBetween(fromIso: string, toIso: string, statuses?: string[]): Promise<ScheduleRow[]> {
  await connection();
  let q = db().from("scheduled_posts").select(SCHEDULE_SELECT).gte("run_at", fromIso).lte("run_at", toIso).order("run_at");
  if (statuses) q = q.in("status", statuses);
  return rows(await q);
}

export async function schedulesByStatus(statuses: string[], limit = 20, ascending = true): Promise<ScheduleRow[]> {
  await connection();
  return rows(
    await db()
      .from("scheduled_posts")
      .select(SCHEDULE_SELECT)
      .in("status", statuses)
      .order("run_at", { ascending })
      .limit(limit),
  );
}

export async function countSchedules(statuses: string[], sinceIso?: string): Promise<number> {
  await connection();
  let q = db().from("scheduled_posts").select("id", { count: "exact", head: true }).in("status", statuses);
  if (sinceIso) q = q.gte("published_at", sinceIso);
  const { count, error } = await q;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

// The current time for this request (keeps impure calls out of component render)
export async function requestTime(): Promise<number> {
  await connection();
  return Date.now();
}

export type AiUsage = { requests: number; inputTokens: number; outputTokens: number; costUsd: number };

// AI usage since the start of the current month (UTC).
export async function aiUsageThisMonth(): Promise<AiUsage> {
  const now = new Date(await requestTime());
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const { data, error } = await db()
    .from("ai_usage")
    .select("input_tokens, output_tokens, cost_usd")
    .gte("created_at", start);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { input_tokens: number; output_tokens: number; cost_usd: number | string | null }[];
  return rows.reduce<AiUsage>(
    (sum, r) => ({
      requests: sum.requests + 1,
      inputTokens: sum.inputTokens + r.input_tokens,
      outputTokens: sum.outputTokens + r.output_tokens,
      costUsd: sum.costUsd + Number(r.cost_usd ?? 0),
    }),
    { requests: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 },
  );
}

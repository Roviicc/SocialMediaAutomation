import "server-only";
import { db } from "./db";
import { getAccessToken } from "./accounts";
import { publishTo } from "./platforms";
import { emptyProblem, mediaProblem, type Account, type Post, type ScheduledPost } from "./types";

const MAX_ATTEMPTS = 3;
const BATCH = 5;
const STUCK_MINUTES = 15;

type Job = ScheduledPost & { posts: Post; accounts: Account };

export type RunSummary = { picked: number; published: number; failed: number; retrying: number };

// Publishes everything that is due. Called every minute by the scheduler, or from "Publish now".
export async function runDuePosts(onlyId?: string): Promise<RunSummary> {
  const summary: RunSummary = { picked: 0, published: 0, failed: 0, retrying: 0 };

  // Anything stuck in "publishing" (the server stopped mid-way) is marked failed, not retried,
  // because it may already be live on the platform and a retry could post it twice.
  const stuckBefore = new Date(Date.now() - STUCK_MINUTES * 60 * 1000).toISOString();
  await db()
    .from("scheduled_posts")
    .update({
      status: "failed",
      last_error: "Interrupted while publishing. Check the platform before retrying, it may already be live.",
    })
    .eq("status", "publishing")
    .lt("updated_at", stuckBefore);

  let query = db()
    .from("scheduled_posts")
    .select("*, posts(*), accounts(*)")
    .eq("status", "queued")
    .order("run_at", { ascending: true })
    .limit(BATCH);
  query = onlyId ? query.eq("id", onlyId) : query.lte("run_at", new Date().toISOString());
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  for (const job of (data ?? []) as Job[]) {
    // Claim the job so two runs never publish the same post
    const { data: claimed } = await db()
      .from("scheduled_posts")
      .update({ status: "publishing", attempts: job.attempts + 1 })
      .eq("id", job.id)
      .eq("status", "queued")
      .select("id");
    if (!claimed?.length) continue;
    summary.picked++;

    try {
      const account = job.accounts;
      const post = job.posts;
      if (account.status === "disabled") throw new Error("This account is disabled.");
      const problem =
        emptyProblem(job.caption ?? post.content, post.media) ?? mediaProblem(account.platform, post.media);
      if (problem) throw new FatalError(problem);

      const accessToken = await getAccessToken(account);
      const result = await publishTo(account.platform, {
        externalId: account.external_id,
        accessToken,
        caption: (job.caption ?? post.content).trim(),
        media: post.media,
        meta: account.meta,
      });

      await db()
        .from("scheduled_posts")
        .update({
          status: "published",
          published_at: new Date().toISOString(),
          platform_post_id: result.id,
          platform_url: result.url,
          last_error: null,
        })
        .eq("id", job.id);
      summary.published++;
    } catch (e) {
      const message = (e as Error).message || String(e);
      const attempts = job.attempts + 1;
      const giveUp = e instanceof FatalError || attempts >= MAX_ATTEMPTS || /expired|reconnect/i.test(message);
      await db()
        .from("scheduled_posts")
        .update(
          giveUp
            ? { status: "failed", last_error: message }
            : {
                status: "queued",
                last_error: message,
                run_at: new Date(Date.now() + attempts * 5 * 60 * 1000).toISOString(),
              },
        )
        .eq("id", job.id);
      if (giveUp) summary.failed++;
      else summary.retrying++;
    }
  }
  return summary;
}

class FatalError extends Error {}

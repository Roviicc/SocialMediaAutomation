"use server";

import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createSessionToken, SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import { runDuePosts } from "@/lib/publisher";
import { planSchedule, writeCaptions, type CaptionResult } from "@/lib/ai";
import {
  emptyProblem,
  mediaProblem,
  PLATFORMS,
  PUBLIC_ACCOUNT_COLUMNS,
  type MediaItem,
  type Platform,
  type Post,
  type PublicAccount,
} from "@/lib/types";
import { appTimeZone } from "@/lib/appTime";

// Every action except login checks the session itself (server actions can be called directly).
async function requireOwner() {
  const jar = await cookies();
  if (!(await verifySessionToken(jar.get(SESSION_COOKIE)?.value))) redirect("/login");
}

function check<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<T>;
}

// ---------- Login ----------

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const password = String(formData.get("password") ?? "");
  const expected = process.env.APP_PASSWORD ?? "";
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) {
    await new Promise((r) => setTimeout(r, 800));
    return "Wrong password.";
  }
  const { token, expires } = await createSessionToken();
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires,
    path: "/",
  });
  const next = String(formData.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

// ---------- Post bank ----------

export async function savePost(formData: FormData) {
  await requireOwner();
  const id = String(formData.get("id") ?? "");
  const media = JSON.parse(String(formData.get("media") ?? "[]")) as MediaItem[];
  const row = {
    title: String(formData.get("title") ?? "").trim(),
    content: String(formData.get("content") ?? ""),
    tags: String(formData.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
    status: String(formData.get("status") ?? "draft"),
    media,
  };
  let postId = id;
  if (id) {
    check(await db().from("posts").update(row).eq("id", id));
  } else {
    postId = check(await db().from("posts").insert(row).select("id").single()).id;
  }
  revalidatePath("/posts");
  redirect(`/posts/${postId}?saved=1`);
}

export async function deletePost(formData: FormData) {
  await requireOwner();
  const id = String(formData.get("id"));
  check(await db().from("posts").delete().eq("id", id));
  revalidatePath("/posts");
  redirect("/posts");
}

export async function duplicatePost(formData: FormData) {
  await requireOwner();
  const id = String(formData.get("id"));
  const post = check(await db().from("posts").select("*").eq("id", id).single()) as Post;
  const copy = check(
    await db()
      .from("posts")
      .insert({ title: `${post.title} (copy)`, content: post.content, media: post.media, tags: post.tags, status: "draft" })
      .select("id")
      .single(),
  );
  redirect(`/posts/${copy.id}`);
}

// ---------- Scheduling ----------

export async function schedulePost(_prev: string | null, formData: FormData): Promise<string | null> {
  await requireOwner();
  const postId = String(formData.get("post_id"));
  const runAt = String(formData.get("run_at") ?? "");
  const accountIds = formData.getAll("account_id").map(String);
  if (!accountIds.length) return "Pick at least one account.";
  if (!runAt || isNaN(Date.parse(runAt))) return "Pick a date and time.";
  if (Date.parse(runAt) < Date.now() - 60_000) return "That time has already passed. Pick a later time.";

  const saved = check(await db().from("posts").select("*").eq("id", postId).single()) as Post;
  // The editor sends what's on screen, so unsaved changes are scheduled (and saved) too
  const hasDraft = formData.has("draft_content");
  let draftMedia = saved.media;
  if (hasDraft) {
    try {
      const parsed = JSON.parse(String(formData.get("draft_media") ?? "[]"));
      if (Array.isArray(parsed)) draftMedia = parsed as MediaItem[];
    } catch {
      return "Couldn't read the post's media. Reload the page and try again.";
    }
  }
  const post: Post = hasDraft
    ? {
        ...saved,
        title: String(formData.get("draft_title") ?? saved.title).trim(),
        content: String(formData.get("draft_content") ?? ""),
        media: draftMedia,
      }
    : saved;

  const accounts = check(
    await db().from("accounts").select(PUBLIC_ACCOUNT_COLUMNS).in("id", accountIds),
  ) as unknown as PublicAccount[];

  const problems = accounts
    .map((a) => {
      const caption = String(formData.get(`caption_${a.id}`) ?? "").trim();
      const p = emptyProblem(caption || post.content, post.media) ?? mediaProblem(a.platform, post.media);
      return p ? `${a.name}: ${p}` : null;
    })
    .filter(Boolean);
  if (problems.length) return [...new Set(problems)].join(" ");

  const changed =
    post.title !== saved.title || post.content !== saved.content || JSON.stringify(post.media) !== JSON.stringify(saved.media);
  const patch = { ...(changed ? { title: post.title, content: post.content, media: post.media } : {}), ...(post.status === "draft" ? { status: "ready" } : {}) };
  if (Object.keys(patch).length) check(await db().from("posts").update(patch).eq("id", postId));

  const rows = accounts.map((a) => {
    const caption = String(formData.get(`caption_${a.id}`) ?? "").trim();
    return {
      post_id: postId,
      account_id: a.id,
      run_at: new Date(runAt).toISOString(),
      caption: caption && caption !== post.content.trim() ? caption : null,
      status: "queued",
      created_by: "me",
    };
  });
  check(await db().from("scheduled_posts").insert(rows));
  revalidatePath("/posts");
  revalidatePath("/schedule");
  revalidatePath("/", "layout");
  redirect(`/posts/${postId}?scheduled=${rows.length}&at=${encodeURIComponent(rows[0].run_at)}`);
}

async function setScheduleStatus(id: string, patch: Record<string, unknown>) {
  check(await db().from("scheduled_posts").update(patch).eq("id", id));
  revalidatePath("/", "layout");
}

export async function cancelSchedule(formData: FormData) {
  await requireOwner();
  await setScheduleStatus(String(formData.get("id")), { status: "cancelled" });
}

export async function approveSchedule(formData: FormData) {
  await requireOwner();
  await setScheduleStatus(String(formData.get("id")), { status: "queued" });
}

export async function approveAll() {
  await requireOwner();
  check(await db().from("scheduled_posts").update({ status: "queued" }).eq("status", "pending_approval"));
  revalidatePath("/", "layout");
}

export async function rejectAll() {
  await requireOwner();
  check(await db().from("scheduled_posts").update({ status: "cancelled" }).eq("status", "pending_approval"));
  revalidatePath("/", "layout");
}

export async function retrySchedule(formData: FormData) {
  await requireOwner();
  await setScheduleStatus(String(formData.get("id")), {
    status: "queued",
    attempts: 0,
    last_error: null,
    run_at: new Date().toISOString(),
  });
}

export async function updateScheduleTime(formData: FormData) {
  await requireOwner();
  const runAt = String(formData.get("run_at") ?? "");
  if (!runAt || isNaN(Date.parse(runAt))) return;
  await setScheduleStatus(String(formData.get("id")), { run_at: new Date(runAt).toISOString() });
}

export async function publishNow(formData: FormData) {
  await requireOwner();
  const id = String(formData.get("id"));
  check(
    await db()
      .from("scheduled_posts")
      .update({ status: "queued", run_at: new Date().toISOString(), last_error: null })
      .eq("id", id)
      .in("status", ["queued", "pending_approval", "failed"]),
  );
  await runDuePosts(id);
  revalidatePath("/", "layout");
}

// ---------- Accounts ----------

export async function disconnectAccount(formData: FormData) {
  await requireOwner();
  check(await db().from("accounts").delete().eq("id", String(formData.get("id"))));
  revalidatePath("/accounts");
}

export async function toggleAccount(formData: FormData) {
  await requireOwner();
  const id = String(formData.get("id"));
  const enable = formData.get("enable") === "1";
  check(await db().from("accounts").update({ status: enable ? "active" : "disabled" }).eq("id", id));
  revalidatePath("/accounts");
}

// ---------- AI ----------

export type AiWriteState = { result?: CaptionResult; error?: string } | null;

export async function aiWrite(_prev: AiWriteState, formData: FormData): Promise<AiWriteState> {
  await requireOwner();
  const idea = String(formData.get("idea") ?? "").trim();
  if (!idea) return { error: "Write an idea or a draft first." };
  let platforms = formData.getAll("platform").map(String).filter((p): p is Platform => PLATFORMS.includes(p as Platform));
  if (!platforms.length) {
    // Nothing ticked: only write captions for platforms that are actually connected.
    const rows = check(await db().from("accounts").select("platform").eq("status", "active")) as { platform: Platform }[];
    platforms = [...new Set(rows.map((r) => r.platform))];
  }
  try {
    return { result: await writeCaptions({ idea, platforms, tone: String(formData.get("tone") ?? "") }) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export type AiPlanState = {
  summary?: string;
  created?: number;
  skipped?: string[];
  autoApproved?: boolean;
  error?: string;
} | null;

export async function aiPlan(_prev: AiPlanState, formData: FormData): Promise<AiPlanState> {
  await requireOwner();
  const instructions = String(formData.get("instructions") ?? "").trim();
  const days = Math.min(Math.max(Number(formData.get("days") ?? 7) || 7, 1), 31);
  const autoApprove = formData.get("auto_approve") === "on";
  const timezone = appTimeZone();

  const accounts = (check(
    await db().from("accounts").select(PUBLIC_ACCOUNT_COLUMNS).eq("status", "active"),
  ) as unknown as PublicAccount[]).filter((a) => {
    const wanted = formData.getAll("account_id").map(String);
    return wanted.length === 0 || wanted.includes(a.id);
  });
  if (!accounts.length) return { error: "Connect (or select) at least one active account first." };

  const posts = check(
    await db().from("posts").select("*").neq("status", "archived").order("updated_at", { ascending: false }).limit(60),
  ) as Post[];

  const now = new Date();
  const until = new Date(now.getTime() + days * 86400000);
  const scheduled = check(
    await db()
      .from("scheduled_posts")
      .select("account_id, run_at, posts(title)")
      .in("status", ["queued", "pending_approval"])
      .gte("run_at", now.toISOString())
      .lte("run_at", until.toISOString()),
  ) as unknown as { account_id: string; run_at: string; posts: { title: string } | null }[];

  let plan;
  try {
    plan = await planSchedule({
      instructions,
      now: now.toISOString(),
      timezone,
      days,
      accounts: accounts.map((a) => ({ id: a.id, platform: a.platform, name: a.name })),
      posts: posts.map((p) => ({
        id: p.id,
        title: p.title,
        content: p.content.slice(0, 600),
        tags: p.tags,
        status: p.status,
        media: p.media.length ? p.media.map((m) => m.type).join(", ") : "none",
      })),
      alreadyScheduled: scheduled.map((s) => ({
        account_id: s.account_id,
        run_at: s.run_at,
        post_title: s.posts?.title ?? "",
      })),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }

  // Check every suggestion before saving it
  const accountById = new Map(accounts.map((a) => [a.id, a]));
  const postById = new Map(posts.map((p) => [p.id, p]));
  const skipped: string[] = [];
  const rows = [];
  for (const item of plan.items) {
    const account = accountById.get(item.account_id);
    if (!account) {
      skipped.push(`Unknown account in plan (${item.account_id}).`);
      continue;
    }
    const when = Date.parse(item.run_at);
    if (isNaN(when) || when < now.getTime() || when > until.getTime() + 86400000) {
      skipped.push(`${account.name}: time "${item.run_at}" is outside the window.`);
      continue;
    }
    let post = item.post_id ? postById.get(item.post_id) : undefined;
    if (item.post_id && !post) {
      skipped.push(`${account.name}: unknown post id.`);
      continue;
    }
    if (!post) {
      if (!item.new_content.trim()) {
        skipped.push(`${account.name}: empty new post.`);
        continue;
      }
      post = check(
        await db()
          .from("posts")
          .insert({ title: item.new_title || "AI post", content: item.new_content, status: "ready", tags: ["ai"] })
          .select("*")
          .single(),
      ) as Post;
      postById.set(post.id, post);
    }
    const problem = mediaProblem(account.platform, post.media);
    if (problem) {
      skipped.push(`${account.name} / "${post.title}": ${problem}`);
      continue;
    }
    rows.push({
      post_id: post.id,
      account_id: account.id,
      run_at: new Date(when).toISOString(),
      caption: item.caption.trim() || null,
      status: autoApprove ? "queued" : "pending_approval",
      created_by: "ai",
      ai_reason: item.reason,
    });
  }
  if (rows.length) check(await db().from("scheduled_posts").insert(rows));
  revalidatePath("/", "layout");
  return { summary: plan.summary, created: rows.length, skipped, autoApproved: autoApprove };
}

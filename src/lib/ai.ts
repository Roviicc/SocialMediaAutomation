import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { db } from "./db";
import { optionalEnv } from "./env";
import { CAPTION_LIMIT, PLATFORM_LABEL, type Platform } from "./types";

// Cheap model for short captions, a stronger one for multi-day plans. Override either in Vercel.
const CAPTION_MODEL = () => optionalEnv("AI_CAPTION_MODEL", "claude-haiku-5-5");
const PLAN_MODEL = () => optionalEnv("AI_PLAN_MODEL", "claude-sonnet-5-5");

// Server-side refusal fallbacks exist for these models only (not Haiku).
const SUPPORTS_FALLBACK = /^claude-(opus-5|sonnet-5-5|fable-5)/;

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

export function aiConfigured(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

const STYLE_GUIDE = `Platform style guide:
- Facebook Page: conversational, 1-3 short paragraphs, a clear call to action, 0-3 hashtags.
- Instagram: strong first line (it is all people see before "more"), line breaks, emojis in moderation, 5-15 relevant hashtags at the end. Max ${CAPTION_LIMIT.instagram} characters.
- LinkedIn: professional and insight-led, short paragraphs, a question or takeaway at the end, 0-5 hashtags. Max ${CAPTION_LIMIT.linkedin} characters.
- TikTok: short and punchy, hook first, 3-6 hashtags. Max ${CAPTION_LIMIT.tiktok} characters.
Write in the same language as the user's idea. Never invent facts, prices, dates or links the user did not give.`;

// List prices in USD per million tokens (input, output). Haiku 5.5's price is for prompts up to 100K tokens.
const PRICES: { match: RegExp; input: number; output: number }[] = [
  { match: /^claude-haiku-5-5/, input: 0.1, output: 0.5 },
  { match: /^claude-sonnet-5/, input: 2, output: 10 },
  { match: /^claude-opus-5-5/, input: 4, output: 20 },
  { match: /^claude-opus-(5|4-[678])/, input: 5, output: 25 },
];

export function estimateCost(model: string, input: number, output: number): number | null {
  const price = PRICES.find((p) => p.match.test(model));
  return price ? (input * price.input + output * price.output) / 1_000_000 : null;
}

// Saves one row per AI call for the usage counter. Never fails the AI request itself.
async function recordUsage(feature: string, model: string, input: number, output: number) {
  console.info(`[ai] ${feature}: ${input} in, ${output} out (${model})`);
  const { error } = await db()
    .from("ai_usage")
    .insert({ feature, model, input_tokens: input, output_tokens: output, cost_usd: estimateCost(model, input, output) });
  if (error) console.error("[ai] could not record usage", error.message);
}

// One structured-output call. Where supported, refusals fall back to another model server-side.
async function structured<T extends z.ZodType>(
  model: string,
  schema: T,
  system: string,
  prompt: string,
  effort: "medium" | "high",
  maxTokens: number,
  label: string,
): Promise<z.infer<T>> {
  const response = await anthropic().beta.messages.parse({
    model,
    max_tokens: maxTokens,
    ...(SUPPORTS_FALLBACK.test(model)
      ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
      : {}),
    output_config: { effort, format: betaZodOutputFormat(schema) },
    system,
    messages: [{ role: "user", content: prompt }],
  });
  await recordUsage(label, response.model, response.usage.input_tokens, response.usage.output_tokens);
  if (response.stop_reason === "refusal") {
    throw new Error("The AI declined this request. Try rephrasing it.");
  }
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new Error("The AI response was incomplete. Try again with a shorter request.");
  }
  return response.parsed_output as z.infer<T>;
}

// ---------- Caption writer ----------

const CaptionSchema = z.object({
  title: z.string().describe("Short internal title for the post bank, under 60 characters"),
  content: z.string().describe("A general-purpose version of the post"),
  variants: z.array(
    z.object({
      platform: z.enum(["facebook", "instagram", "linkedin", "tiktok"]),
      caption: z.string(),
    }),
  ),
});

export type CaptionResult = z.infer<typeof CaptionSchema>;

export async function writeCaptions(input: {
  idea: string;
  platforms: Platform[];
  tone?: string;
}): Promise<CaptionResult> {
  const platforms = input.platforms.length ? input.platforms : (["facebook", "instagram", "linkedin", "tiktok"] as Platform[]);
  return structured(
    CAPTION_MODEL(),
    CaptionSchema,
    `You write social media posts for the owner of this tool. ${STYLE_GUIDE}`,
    `Idea or draft:
"""
${input.idea}
"""
${input.tone ? `Tone: ${input.tone}\n` : ""}Write a title, a general version, and one caption for each of: ${platforms
      .map((p) => `${p} (${PLATFORM_LABEL[p]})`)
      .join(", ")}.`,
    "medium",
    6000,
    "captions",
  );
}

// ---------- Schedule planner ----------

const PlanSchema = z.object({
  summary: z.string().describe("Two or three sentences explaining the plan to the owner"),
  items: z.array(
    z.object({
      post_id: z.string().describe("Id of an existing post from the bank, or an empty string for a new post"),
      new_title: z.string().describe("Title for a new post; empty when post_id is set"),
      new_content: z.string().describe("Content for a new post; empty when post_id is set"),
      account_id: z.string().describe("Id of the account to publish to"),
      run_at: z.string().describe("ISO 8601 date-time with timezone offset"),
      caption: z.string().describe("Final caption tailored to this account's platform"),
      reason: z.string().describe("One short sentence on why this post goes here at this time"),
    }),
  ),
});

export type Plan = z.infer<typeof PlanSchema>;

export type PlannerContext = {
  instructions: string;
  now: string;
  timezone: string;
  days: number;
  accounts: { id: string; platform: Platform; name: string }[];
  posts: { id: string; title: string; content: string; tags: string[]; media: string; status: string }[];
  alreadyScheduled: { account_id: string; run_at: string; post_title: string }[];
};

export async function planSchedule(ctx: PlannerContext): Promise<Plan> {
  return structured(
    PLAN_MODEL(),
    PlanSchema,
    `You are the social media scheduler for the owner of this tool. You plan posts from their post bank onto their connected accounts.
Rules:
- Only use account ids and post ids that appear in the data. Use an empty post_id only when the owner asks for new content or the bank has nothing suitable; new posts are text-only.
- Respect media needs: Instagram needs at least one image or video; TikTok needs exactly one video. Never schedule a post onto a platform it can't go to.
- Every run_at must be in the future, within the next ${ctx.days} days, in the owner's timezone (${ctx.timezone}), at sensible local times for that platform. Spread posts out and avoid times already taken.
- Don't repeat the same post on the same account within the plan unless asked.
- Follow the owner's instructions over these defaults.
${STYLE_GUIDE}`,
    `Owner's instructions:
"""
${ctx.instructions || "Fill the next days with a balanced schedule from my bank."}
"""

Current time: ${ctx.now} (timezone ${ctx.timezone})
Planning window: next ${ctx.days} days

Connected accounts (JSON):
${JSON.stringify(ctx.accounts)}

Post bank (JSON; media describes attachments):
${JSON.stringify(ctx.posts)}

Already scheduled (JSON):
${JSON.stringify(ctx.alreadyScheduled)}`,
    "medium",
    12000,
    "planner",
  );
}

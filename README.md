# Social Media Automation

A private web app to **bank** posts, **schedule** them, and **auto-publish** to
Facebook Pages, Instagram, LinkedIn and TikTok, with Claude AI to write captions and plan your week.

Single user (you), password login. Built with Next.js 16, Tailwind, Supabase and the Claude API.

## What's inside

| Page | What it does |
|---|---|
| Dashboard | Counts, AI suggestions waiting for approval, what's up next, failures with Retry |
| Post bank | All your posts (text, images, video, tags, status) |
| Post editor | Write or ✨ generate with AI, upload media, schedule to accounts with per-platform captions |
| Schedule | Upcoming / published / everything, grouped by day: publish now, change time, cancel, retry |
| AI planner | "Fill next week with…" → AI picks posts from your bank, writes captions, schedules (approval or autopilot) |
| Accounts | Connect Facebook + Instagram, LinkedIn, TikTok; see expiry; disable/disconnect |

Publishing runs every minute: Supabase `pg_cron` calls `/api/cron/publish`, which posts everything due,
retries failures up to 3 times, and records the link to each published post.

## Setup (about 30 minutes)

### 1. Supabase (database + media storage), free tier is fine
1. Create a project at supabase.com.
2. SQL editor → run `supabase/migrations/0001_init.sql`.
3. Project Settings → API: copy the URL, the `anon`/publishable key and the `service_role` key.

### 2. Deploy to Vercel
1. Import this GitHub repo in Vercel.
2. Add the environment variables from `.env.example` (Settings → Environment Variables).
   Generate secrets with `openssl rand -base64 32` (SESSION_SECRET, TOKEN_ENCRYPTION_KEY) and `openssl rand -hex 24` (CRON_SECRET).
3. Deploy, then set `APP_URL` to your site's URL (e.g. `https://my-posts.vercel.app`) and redeploy.

### 3. Turn on the scheduler
In the Supabase SQL editor, open `supabase/migrations/0002_cron.sql`, replace `YOUR_APP_URL` and
`YOUR_CRON_SECRET`, and run it. (Enable the `pg_cron` and `pg_net` extensions if asked.)

### 4. Developer apps
All three need these public pages (already built in): `https://YOUR_DOMAIN/privacy` and `https://YOUR_DOMAIN/terms`.

**Meta (Facebook Pages + Instagram)**: developers.facebook.com → Create app (Business).
- Add Facebook Login. Valid OAuth Redirect URI: `https://YOUR_DOMAIN/api/connect/meta/callback`
- Permissions: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `business_management`,
  `instagram_basic`, `instagram_content_publish`
- Instagram must be a Business or Creator account linked to your Facebook Page.
- If you use "Facebook Login for Business", put its configuration id in `META_CONFIG_ID`.
- In development mode it works for you as app admin; app review is needed only for other people.
- Env: `META_APP_ID`, `META_APP_SECRET`

**LinkedIn**: linkedin.com/developers → Create app.
- Products: "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn".
- Auth → Redirect URL: `https://YOUR_DOMAIN/api/connect/linkedin/callback`
- Env: `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`
- LinkedIn logins last ~60 days; the Accounts page warns you, then click Reconnect.

**TikTok**: developers.tiktok.com → Create app.
- Products: Login Kit + Content Posting API (enable Direct Post).
- Scopes: `user.info.basic`, `video.publish`, `video.upload`
- Redirect URI: `https://YOUR_DOMAIN/api/connect/tiktok/callback`
- Env: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`
- Until TikTok audits the app, posts must be private: keep `TIKTOK_PRIVACY_LEVEL=SELF_ONLY`.
  After approval set it to `PUBLIC_TO_EVERYONE`. `TIKTOK_POST_MODE=INBOX` sends videos to your TikTok drafts instead.

### 5. AI
Create an API key at console.anthropic.com and set `ANTHROPIC_API_KEY`.
Captions use Claude Haiku 5.5 and the weekly planner uses Claude Sonnet 5.5, both at medium effort.
Override them with `AI_CAPTION_MODEL` and `AI_PLAN_MODEL`. If a planner request is declined, the API retries
it on a fallback model automatically. Each AI call logs its token usage in the Vercel logs.

## Local development

```bash
npm install
cp .env.example .env.local   # fill it in; APP_URL=http://localhost:3000
npm run dev
```
Platform logins need a public HTTPS redirect URL, so test connecting accounts on the deployed site.

## Design
Design tokens live in `src/app/globals.css` and match the Figma variables 1:1 (`color/*`, `radius/*`, `space/*`).

## Platform limits (enforced in the app)
- Instagram: needs 1–10 images/videos; caption ≤ 2,200 characters.
- TikTok: exactly one video.
- Facebook / LinkedIn: text, images, or one video.

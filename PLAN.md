# Social Media Automation — Plan

A website where you connect your social accounts once, keep a bank of posts, schedule them,
and let AI draft, adapt and schedule posts for you.

Target platforms (direct APIs, developer apps configured by the owner):
**Facebook Pages, Instagram (Business/Creator), LinkedIn, TikTok.**

Users: **single user (the owner), internal tool.** Login is one password (`APP_PASSWORD`); no user accounts.

> **Status:** built. See `README.md` for setup. Changes from the first draft: password login instead of
> Supabase Auth, and Supabase `pg_cron` runs the publisher every minute instead of Trigger.dev (one less service).

---

## 1. Features

| Area | What it does |
|---|---|
| Accounts | Connect each platform once via its login screen. Tokens stored encrypted and refreshed automatically. Warns before a connection expires. |
| Post bank | Library of drafts: text, images, video, hashtags, tags (e.g. `evergreen`, `promo`). |
| Variants | One idea, a tailored version per platform (caption length, hashtags, tone). |
| Scheduler | Calendar view. Pick an exact time, or add to a queue that fills preset weekly time slots. |
| Publisher | Background worker posts at the scheduled time, retries on failure, logs every result. |
| AI assistant | Writes captions, rewrites per platform, and can fill the schedule from the bank. Runs in **approval mode** (you OK each post) or **autopilot**. |
| Dashboard | Upcoming, published, failed (with the reason), and connection health. |

## 2. Tech stack

| Layer | Choice |
|---|---|
| Website and backend | Next.js (App Router) + TypeScript, Tailwind CSS, shadcn/ui |
| Hosting | Vercel |
| Database, login, file storage | Supabase (Postgres, Auth, Storage) |
| Scheduled jobs | Supabase pg_cron calls `/api/cron/publish` every minute; retries and token refresh happen there |
| AI | Claude API: Haiku 5.5 for captions, Sonnet 5.5 for planning (medium effort), structured outputs |
| Token security | AES-256-GCM encryption, key kept in an environment variable |
| Login | One password (`APP_PASSWORD`), signed httpOnly cookie |

## 3. Developer app checklist

All four platforms need a **public HTTPS website** with a **privacy policy** and **terms** page
before review. That is why Phase 1 deploys to Vercel straight away.

Redirect URIs to register (replace the domain with yours):

```
https://YOUR_DOMAIN/api/connect/meta/callback
https://YOUR_DOMAIN/api/connect/linkedin/callback
https://YOUR_DOMAIN/api/connect/tiktok/callback
```

### Meta (Facebook Pages and Instagram, one app)
- Use case: Facebook Login for Business. One login connects both your Page and the Instagram account linked to it.
- Permissions: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`,
  `instagram_basic`, `instagram_content_publish`, `business_management`.
- Instagram must be a Business or Creator account **linked to a Facebook Page**.
- Instagram pulls media from a public URL. The app serves it from Supabase Storage.
- Tokens: a long-lived user token lasts about 60 days. Page tokens made from it don't expire.
- Expect app review and business verification for live use. In development mode it works for app admins and testers.
- Env: `META_APP_ID`, `META_APP_SECRET`

### LinkedIn
- Products: "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn".
- Scopes: `openid`, `profile`, `email`, `w_member_social`.
- Company pages also need the Community Management API (`w_organization_social`), which requires a separate approval.
- Tokens last about 60 days, and most apps get no refresh token. Plan for a reconnect prompt every ~2 months.
- Env: `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`

### TikTok
- Products: Login Kit and Content Posting API.
- Scopes: `user.info.basic`, `video.publish` (direct post), `video.upload` (send to TikTok drafts).
- **Until the app passes TikTok's audit, direct posts can only go out as private.** Drafts work before that.
- Upload either by file chunks or from a URL. The URL option needs your domain verified in TikTok's developer portal.
- Tokens: the access token lasts 24 hours and the refresh token about a year. Refreshed automatically.
- Env: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`

## 4. Data model

```
users              (Supabase Auth)
social_accounts    id, user_id, platform, external_id, name, access_token_enc,
                   refresh_token_enc, expires_at, scopes, status
posts              id, user_id, title, body, media[], tags[], status (draft|ready|archived)
post_variants      id, post_id, social_account_id, body, media[], options (json)
schedules          id, post_variant_id, run_at, status (queued|publishing|published|failed),
                   job_id, attempts
queue_slots        id, user_id, social_account_id, weekday, time, timezone
publish_logs       id, schedule_id, platform_post_id, url, error, created_at
ai_runs            id, user_id, prompt, actions (json), approved_at
```

## 5. Build phases

1. **Foundation (week 1):** Next.js + Supabase setup, login, post bank (create, edit, delete),
   media uploads, privacy and terms pages, deploy to Vercel (you need the URL for the developer apps).
2. **Connections (weeks 2–3):** Meta (Facebook + Instagram), LinkedIn and TikTok connect flows,
   encrypted tokens, "publish now", logs.
3. **Scheduler (week 4):** calendar, queue slots, Trigger.dev jobs with retries,
   token refresh job, failure alerts.
4. **AI (week 5):** caption writer, per-platform rewrites, assistant chat with tools
   (`list_bank`, `create_variant`, `schedule_post`), approval mode and autopilot.
5. **Later:** analytics, best-time suggestions, bulk CSV import, more platforms, team workspaces.

## 6. Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
TOKEN_ENCRYPTION_KEY=          # 32-byte random key, base64
META_APP_ID=
META_APP_SECRET=
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=
TIKTOK_CLIENT_KEY=
TIKTOK_CLIENT_SECRET=
TRIGGER_SECRET_KEY=
ANTHROPIC_API_KEY=
```

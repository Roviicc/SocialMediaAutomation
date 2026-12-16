-- Social Media Automation: database schema.
-- Run this once in the Supabase SQL editor (or with `supabase db push`).

create extension if not exists pgcrypto;

-- Connected social accounts (one row per Facebook Page, Instagram account, LinkedIn profile, TikTok account)
create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('facebook', 'instagram', 'linkedin', 'tiktok')),
  external_id text not null,
  name text not null,
  avatar_url text,
  access_token_enc text not null,
  refresh_token_enc text,
  expires_at timestamptz,
  refresh_expires_at timestamptz,
  meta jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active', 'expired', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (platform, external_id)
);

-- The post bank
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  content text not null default '',
  media jsonb not null default '[]'::jsonb,   -- [{ url, path, type: 'image'|'video', mime, size }]
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'ready', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per (post, account, time) to publish
create table if not exists scheduled_posts (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  account_id uuid not null references accounts(id) on delete cascade,
  caption text,                               -- per-platform caption; null = use the post's content
  run_at timestamptz not null,
  status text not null default 'queued'
    check (status in ('pending_approval', 'queued', 'publishing', 'published', 'failed', 'cancelled')),
  attempts int not null default 0,
  last_error text,
  platform_post_id text,
  platform_url text,
  published_at timestamptz,
  created_by text not null default 'me' check (created_by in ('me', 'ai')),
  ai_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists scheduled_posts_due_idx on scheduled_posts (status, run_at);
create index if not exists scheduled_posts_post_idx on scheduled_posts (post_id);
create index if not exists scheduled_posts_account_idx on scheduled_posts (account_id);

-- Keep updated_at fresh
create or replace function touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists accounts_touch on accounts;
create trigger accounts_touch before update on accounts for each row execute function touch_updated_at();
drop trigger if exists posts_touch on posts;
create trigger posts_touch before update on posts for each row execute function touch_updated_at();
drop trigger if exists scheduled_posts_touch on scheduled_posts;
create trigger scheduled_posts_touch before update on scheduled_posts for each row execute function touch_updated_at();

-- Only the server (service role key) may read or write these tables.
-- RLS on with no policies = the public anon key gets nothing.
alter table accounts enable row level security;
alter table posts enable row level security;
alter table scheduled_posts enable row level security;

-- Public bucket for post media. Instagram and Facebook fetch media from a public URL.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

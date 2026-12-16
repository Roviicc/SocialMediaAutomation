-- One row per AI request, for the "AI usage this month" counter.
create table if not exists ai_usage (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  feature text not null,          -- 'captions' | 'planner'
  model text not null,            -- the model that actually answered
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cost_usd numeric(10, 6)         -- estimate from list prices; null for unknown models
);
create index if not exists ai_usage_created_idx on ai_usage (created_at);
alter table ai_usage enable row level security;

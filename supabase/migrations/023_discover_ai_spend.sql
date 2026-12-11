-- Monthly ledger for Discover narrative generations.
-- One row per OpenRouter call. The app sums cost_usd for the UTC calendar
-- month and stops new generations at DISCOVER_AI_MONTHLY_BUDGET_USD.
--
-- Row level security is on. There are no policies for anon or authenticated,
-- so those roles cannot read or write. The service role bypasses row level
-- security. Grants for anon and authenticated are revoked. service_role may
-- only select and insert.

create table if not exists public.discover_ai_spend (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  model text not null,
  symbol text,
  prompt_tokens integer,
  completion_tokens integer,
  cost_usd numeric(18, 10) not null,
  cost_source text not null,
  constraint discover_ai_spend_cost_usd_nonnegative check (cost_usd >= 0),
  constraint discover_ai_spend_cost_source_check check (
    cost_source in ('openrouter', 'token_price')
  ),
  constraint discover_ai_spend_prompt_tokens_nonnegative check (
    prompt_tokens is null or prompt_tokens >= 0
  ),
  constraint discover_ai_spend_completion_tokens_nonnegative check (
    completion_tokens is null or completion_tokens >= 0
  )
);

create index if not exists discover_ai_spend_created_at_idx
  on public.discover_ai_spend (created_at);

alter table public.discover_ai_spend enable row level security;

revoke all on table public.discover_ai_spend from public, anon, authenticated, service_role;
grant select, insert on table public.discover_ai_spend to service_role;

revoke all on sequence public.discover_ai_spend_id_seq from public, anon, authenticated, service_role;
grant usage, select on sequence public.discover_ai_spend_id_seq to service_role;

comment on table public.discover_ai_spend is
  'USD cost of each narrative generation. Service role only. Sum created_at within the UTC month.';

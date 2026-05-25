-- ============================================================================
-- YTM VEILLE - Observability, Usage Metering & Billing Foundation
-- Passive platform layer for auditable usage, quotas, analytics, and future
-- billing. No business domain is modified by this migration.
-- ============================================================================

create table if not exists usage_metering_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  feature_key text not null,
  meter_key text not null,
  quantity numeric(18, 4) not null check (quantity >= 0),
  unit text not null,
  event_origin text not null,
  event_name text null,
  event_id uuid null references events(id) on delete set null,
  metering_version text not null default 'usage-metering-v1',
  quota_policy_version text null,
  idempotency_key text not null,
  correlation_id uuid not null,
  causation_id uuid null,
  source text not null,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (idempotency_key)
);

create table if not exists usage_quota_policies (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  plan_key text not null default 'free',
  feature_key text not null,
  meter_key text not null,
  quota_period text not null
    check (quota_period in ('rolling_10m', 'daily', 'monthly', 'lifetime')),
  limit_quantity numeric(18, 4) not null check (limit_quantity >= 0),
  unit text not null,
  version text not null default 'quota-policy-v1',
  status text not null default 'active'
    check (status in ('active', 'archived')),
  effective_from timestamptz not null default now(),
  effective_until timestamptz null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists usage_quota_overrides (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  policy_id uuid null references usage_quota_policies(id) on delete set null,
  feature_key text not null,
  meter_key text not null,
  quota_period text not null
    check (quota_period in ('rolling_10m', 'daily', 'monthly', 'lifetime')),
  limit_quantity numeric(18, 4) not null check (limit_quantity >= 0),
  unit text not null,
  version text not null default 'quota-override-v1',
  status text not null default 'active'
    check (status in ('active', 'archived')),
  reason text null,
  effective_from timestamptz not null default now(),
  effective_until timestamptz null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists usage_rollups_daily (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  usage_date date not null,
  feature_key text not null,
  meter_key text not null,
  event_origin text not null,
  quantity numeric(18, 4) not null default 0 check (quantity >= 0),
  unit text not null,
  metering_version text not null default 'usage-metering-v1',
  source text not null default 'usage.rollup',
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (
    workspace_id,
    user_id,
    usage_date,
    feature_key,
    meter_key,
    event_origin,
    unit,
    metering_version
  )
);

create table if not exists billing_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  ledger_type text not null
    check (ledger_type in ('usage', 'credit', 'adjustment', 'charge')),
  status text not null default 'pending'
    check (status in ('pending', 'posted', 'void')),
  feature_key text null,
  meter_key text null,
  quantity numeric(18, 4) null check (quantity is null or quantity >= 0),
  unit text null,
  amount_cents integer null,
  currency text not null default 'usd',
  source_usage_event_id uuid null references usage_metering_events(id) on delete set null,
  idempotency_key text not null,
  correlation_id uuid not null,
  source text not null,
  metadata jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (idempotency_key)
);

create table if not exists analytics_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  name text not null,
  version integer not null default 1,
  event_origin text not null,
  actor_type text not null
    check (actor_type in ('system', 'user', 'admin', 'agent', 'service')),
  actor_id uuid null,
  session_id text null,
  correlation_id uuid not null,
  causation_id uuid null,
  source text not null,
  properties jsonb not null default '{}',
  metadata jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_usage_metering_user_occurred
  on usage_metering_events(user_id, occurred_at desc);

create index if not exists idx_usage_metering_workspace_occurred
  on usage_metering_events(workspace_id, occurred_at desc);

create index if not exists idx_usage_metering_feature_meter
  on usage_metering_events(feature_key, meter_key, occurred_at desc);

create index if not exists idx_usage_metering_origin
  on usage_metering_events(event_origin, occurred_at desc);

create index if not exists idx_usage_quota_policies_lookup
  on usage_quota_policies(plan_key, feature_key, meter_key, quota_period, status);

create index if not exists idx_usage_quota_overrides_user_lookup
  on usage_quota_overrides(user_id, feature_key, meter_key, quota_period, status);

create index if not exists idx_usage_rollups_user_date
  on usage_rollups_daily(user_id, usage_date desc);

create index if not exists idx_usage_rollups_feature_date
  on usage_rollups_daily(feature_key, meter_key, usage_date desc);

create index if not exists idx_billing_ledger_user_created
  on billing_ledger_entries(user_id, created_at desc);

create index if not exists idx_billing_ledger_status
  on billing_ledger_entries(status, created_at desc);

create index if not exists idx_analytics_events_user_occurred
  on analytics_events(user_id, occurred_at desc);

create index if not exists idx_analytics_events_name_origin
  on analytics_events(name, event_origin, occurred_at desc);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_usage_quota_policies_updated_at'
  ) then
    create trigger trg_usage_quota_policies_updated_at
      before update on usage_quota_policies
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_usage_quota_overrides_updated_at'
  ) then
    create trigger trg_usage_quota_overrides_updated_at
      before update on usage_quota_overrides
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_usage_rollups_daily_updated_at'
  ) then
    create trigger trg_usage_rollups_daily_updated_at
      before update on usage_rollups_daily
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_billing_ledger_entries_updated_at'
  ) then
    create trigger trg_billing_ledger_entries_updated_at
      before update on billing_ledger_entries
      for each row
      execute function set_updated_at();
  end if;
end $$;

alter table usage_metering_events enable row level security;
alter table usage_quota_policies enable row level security;
alter table usage_quota_overrides enable row level security;
alter table usage_rollups_daily enable row level security;
alter table billing_ledger_entries enable row level security;
alter table analytics_events enable row level security;


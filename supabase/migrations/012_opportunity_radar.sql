-- ═══════════════════════════════════════════════════════════════
-- YTM VEILLE - Opportunity Radar
-- Versioned, deterministic, trend-linked opportunities.
-- ═══════════════════════════════════════════════════════════════

create table if not exists opportunities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  status text not null default 'active'
    check (status in ('active', 'archived', 'dismissed')),
  source_type text not null default 'trend'
    check (source_type in ('trend', 'trend_v2', 'manual')),
  title text not null,
  summary text not null,
  problem_statement text not null,
  target_users text[] not null default '{}',
  market_context text not null,
  why_now text not null,
  france_angle text not null,
  risk_summary text not null,
  next_actions jsonb not null default '[]',
  latest_version_id uuid null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists opportunity_versions (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  generation_version text not null,
  input_hash text not null,
  snapshot_data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (opportunity_id, version_number)
);

alter table opportunities
  drop constraint if exists fk_opportunities_latest_version;

alter table opportunities
  add constraint fk_opportunities_latest_version
  foreign key (latest_version_id)
  references opportunity_versions(id)
  on delete set null;

create table if not exists opportunity_trend_links (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  trend_id uuid not null references trends(id) on delete restrict,
  link_type text not null default 'primary'
    check (link_type in ('primary', 'supporting')),
  source_snapshot jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (opportunity_id, trend_id)
);

create table if not exists opportunity_scores (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  opportunity_version_id uuid not null references opportunity_versions(id) on delete cascade,
  score_name text not null,
  score_version text not null,
  score_value numeric(6, 2) not null check (score_value >= 0 and score_value <= 100),
  factors jsonb not null default '{}',
  weights jsonb not null default '{}',
  reason_codes text[] not null default '{}',
  explanation jsonb not null default '{}',
  input_hash text not null,
  computed_by text not null default 'opportunity-radar.deterministic',
  computed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (opportunity_version_id, score_name, score_version, input_hash)
);

create table if not exists opportunity_actions (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  user_id uuid not null,
  action_type text not null check (action_type in ('saved', 'opened', 'dismissed', 'archived')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_opportunities_user_status_updated
  on opportunities(user_id, status, updated_at desc);

create index if not exists idx_opportunities_latest_version
  on opportunities(latest_version_id);

create index if not exists idx_opportunity_versions_opportunity_created
  on opportunity_versions(opportunity_id, created_at desc);

create index if not exists idx_opportunity_trend_links_trend
  on opportunity_trend_links(trend_id);

create index if not exists idx_opportunity_scores_lookup
  on opportunity_scores(opportunity_id, score_name, score_version);

create index if not exists idx_opportunity_actions_user_type
  on opportunity_actions(user_id, action_type, created_at desc)
  where deleted_at is null;

create unique index if not exists uniq_opportunity_actions_active
  on opportunity_actions(opportunity_id, user_id, action_type)
  where deleted_at is null;

drop trigger if exists trg_opportunities_updated_at on opportunities;
create trigger trg_opportunities_updated_at
  before update on opportunities
  for each row
  execute function set_updated_at();

drop trigger if exists trg_opportunity_actions_updated_at on opportunity_actions;
create trigger trg_opportunity_actions_updated_at
  before update on opportunity_actions
  for each row
  execute function set_updated_at();

alter table opportunities enable row level security;
alter table opportunity_versions enable row level security;
alter table opportunity_trend_links enable row level security;
alter table opportunity_scores enable row level security;
alter table opportunity_actions enable row level security;

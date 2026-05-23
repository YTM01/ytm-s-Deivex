-- ============================================================================
-- YTM VEILLE - Today Brief
-- Mobile-first daily digest built from existing trends without replacing them.
-- ============================================================================

create table if not exists daily_briefs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  brief_date date not null default current_date,
  title text not null,
  summary text not null,
  status text not null default 'draft'
    check (status in ('draft', 'generated', 'archived', 'failed')),
  generation_version text not null,
  source text not null default 'deterministic',
  expires_at timestamptz null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists daily_brief_items (
  id uuid primary key default gen_random_uuid(),
  daily_brief_id uuid not null references daily_briefs(id) on delete cascade,
  trend_id uuid not null references trends(id) on delete cascade,
  position integer not null check (position > 0),
  generation_version text not null,
  title text not null,
  summary text not null,
  why_it_matters text not null,
  quick_action_label text not null,
  score integer not null check (score >= 0 and score <= 100),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists daily_brief_item_actions (
  id uuid primary key default gen_random_uuid(),
  daily_brief_item_id uuid not null references daily_brief_items(id) on delete cascade,
  trend_id uuid not null references trends(id) on delete cascade,
  user_id uuid null,
  action_type text not null check (action_type in ('saved', 'archived', 'opened')),
  generation_version text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_daily_briefs_user_date
  on daily_briefs(user_id, brief_date desc);

create index if not exists idx_daily_briefs_status_date
  on daily_briefs(status, brief_date desc);

create unique index if not exists uniq_daily_briefs_user_date_generation
  on daily_briefs(user_id, brief_date, generation_version)
  where user_id is not null and status in ('draft', 'generated', 'failed');

create index if not exists idx_daily_brief_items_brief_position
  on daily_brief_items(daily_brief_id, position);

create unique index if not exists uniq_daily_brief_items_brief_trend
  on daily_brief_items(daily_brief_id, trend_id);

create unique index if not exists uniq_daily_brief_items_brief_position
  on daily_brief_items(daily_brief_id, position);

create index if not exists idx_daily_brief_item_actions_user_item
  on daily_brief_item_actions(user_id, daily_brief_item_id)
  where deleted_at is null;

create unique index if not exists uniq_daily_brief_item_actions_active
  on daily_brief_item_actions(daily_brief_item_id, user_id, action_type)
  where user_id is not null and deleted_at is null;

drop trigger if exists trg_daily_briefs_updated_at on daily_briefs;
create trigger trg_daily_briefs_updated_at
  before update on daily_briefs
  for each row
  execute function set_updated_at();

drop trigger if exists trg_daily_brief_item_actions_updated_at on daily_brief_item_actions;
create trigger trg_daily_brief_item_actions_updated_at
  before update on daily_brief_item_actions
  for each row
  execute function set_updated_at();

alter table daily_briefs enable row level security;
alter table daily_brief_items enable row level security;
alter table daily_brief_item_actions enable row level security;

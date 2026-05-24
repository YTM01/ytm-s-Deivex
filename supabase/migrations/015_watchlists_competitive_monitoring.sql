-- ============================================================================
-- YTM VEILLE - Watchlists & Competitive Monitoring
-- Passive bounded context for user watchlists, competitor snapshots, change
-- detection and versioned competitive research reports.
-- ============================================================================

create table if not exists watchlists (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  name text not null,
  description text null,
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  visibility text not null default 'private'
    check (visibility in ('private', 'workspace')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists watchlist_keywords (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  watchlist_id uuid not null references watchlists(id) on delete cascade,
  keyword text not null,
  match_type text not null default 'contains'
    check (match_type in ('contains', 'exact', 'regex')),
  weight numeric(6, 2) not null default 1 check (weight >= 0),
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists watchlist_sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  watchlist_id uuid not null references watchlists(id) on delete cascade,
  source_id uuid null,
  source_url text null,
  source_type text not null default 'web'
    check (source_type in ('web', 'rss', 'social', 'api', 'manual')),
  label text null,
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  check (source_id is not null or source_url is not null)
);

create table if not exists competitors (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  name text not null,
  website_url text null,
  description text null,
  category text null,
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists watchlist_competitors (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  watchlist_id uuid not null references watchlists(id) on delete cascade,
  competitor_id uuid not null references competitors(id) on delete cascade,
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists competitor_sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  competitor_id uuid not null references competitors(id) on delete cascade,
  source_url text not null,
  source_type text not null default 'website'
    check (source_type in ('website', 'pricing', 'changelog', 'blog', 'docs', 'social', 'jobs', 'other')),
  label text null,
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  last_snapshot_at timestamptz null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists monitoring_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  watchlist_id uuid null references watchlists(id) on delete cascade,
  competitor_id uuid null references competitors(id) on delete cascade,
  job_type text not null default 'manual_monitor'
    check (job_type in ('manual_monitor', 'manual_snapshot', 'manual_change_detection', 'scheduled_monitor')),
  status text not null default 'pending'
    check (status in ('pending', 'running', 'completed', 'failed', 'cancelled')),
  scheduled_for timestamptz null,
  timeout_seconds integer not null default 60 check (timeout_seconds > 0 and timeout_seconds <= 900),
  job_lock_key text null,
  input_hash text not null,
  execution_metadata jsonb not null default '{}',
  result_summary jsonb not null default '{}',
  error_message text null,
  started_at timestamptz null,
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (watchlist_id is not null or competitor_id is not null)
);

create table if not exists monitoring_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  monitoring_job_id uuid null references monitoring_jobs(id) on delete set null,
  watchlist_id uuid null references watchlists(id) on delete set null,
  competitor_id uuid null references competitors(id) on delete set null,
  run_type text not null default 'manual_monitor'
    check (run_type in ('manual_monitor', 'snapshot', 'change_detection', 'research')),
  status text not null default 'running'
    check (status in ('running', 'completed', 'failed', 'cancelled')),
  triggered_by text not null default 'user'
    check (triggered_by in ('user', 'admin', 'system', 'service')),
  attempt_number integer not null default 1 check (attempt_number > 0),
  idempotency_key text not null,
  input_hash text not null,
  execution_metadata jsonb not null default '{}',
  result_summary jsonb not null default '{}',
  error_message text null,
  started_at timestamptz not null default now(),
  completed_at timestamptz null,
  duration_ms integer null check (duration_ms is null or duration_ms >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists competitor_snapshots (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  competitor_id uuid not null references competitors(id) on delete cascade,
  competitor_source_id uuid not null references competitor_sources(id) on delete cascade,
  monitoring_run_id uuid null references monitoring_runs(id) on delete set null,
  snapshot_version text not null,
  capture_version text not null,
  input_hash text not null,
  content_hash text not null,
  normalized_hash text not null,
  title text null,
  summary text null,
  raw_content text null,
  normalized_content jsonb not null default '{}',
  source_metadata jsonb not null default '{}',
  http_metadata jsonb not null default '{}',
  capture_status text not null default 'captured'
    check (capture_status in ('captured', 'failed', 'skipped')),
  captured_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists competitor_changes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  competitor_id uuid not null references competitors(id) on delete cascade,
  competitor_source_id uuid not null references competitor_sources(id) on delete cascade,
  previous_snapshot_id uuid null references competitor_snapshots(id) on delete set null,
  current_snapshot_id uuid not null references competitor_snapshots(id) on delete cascade,
  change_version text not null,
  input_hash text not null,
  change_hash text not null,
  change_type text not null default 'content'
    check (change_type in ('content', 'pricing', 'positioning', 'feature', 'availability', 'metadata', 'unknown')),
  severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high')),
  title text not null,
  summary text not null,
  diff_data jsonb not null default '{}',
  reason_codes text[] not null default '{}',
  status text not null default 'active'
    check (status in ('active', 'dismissed', 'archived')),
  detected_at timestamptz not null default now(),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists competitive_research_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  watchlist_id uuid null references watchlists(id) on delete set null,
  competitor_id uuid null references competitors(id) on delete set null,
  title text not null,
  scope text not null default 'watchlist'
    check (scope in ('watchlist', 'competitor', 'market')),
  status text not null default 'draft'
    check (status in ('draft', 'generated', 'failed', 'archived')),
  latest_version_id uuid null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  check (watchlist_id is not null or competitor_id is not null)
);

create table if not exists competitive_research_report_versions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references competitive_research_reports(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  generation_version text not null,
  prompt_version text not null,
  input_hash text not null,
  status text not null default 'generated'
    check (status in ('pending', 'generated', 'failed')),
  report_snapshot jsonb not null default '{}',
  rendered_markdown text null,
  generation_metadata jsonb not null default '{}',
  error_message text null,
  created_at timestamptz not null default now(),
  unique (report_id, version_number)
);

alter table competitive_research_reports
  drop constraint if exists fk_competitive_research_reports_latest_version;

alter table competitive_research_reports
  add constraint fk_competitive_research_reports_latest_version
  foreign key (latest_version_id)
  references competitive_research_report_versions(id)
  on delete set null;

create index if not exists idx_watchlists_user_status
  on watchlists(user_id, status, updated_at desc)
  where deleted_at is null;

create unique index if not exists uniq_watchlists_user_name_active
  on watchlists(user_id, lower(name))
  where deleted_at is null and status in ('active', 'paused');

create index if not exists idx_watchlist_keywords_watchlist
  on watchlist_keywords(watchlist_id, status)
  where deleted_at is null;

create unique index if not exists uniq_watchlist_keywords_active
  on watchlist_keywords(watchlist_id, lower(keyword), match_type)
  where deleted_at is null and status in ('active', 'paused');

create index if not exists idx_watchlist_sources_watchlist
  on watchlist_sources(watchlist_id, status)
  where deleted_at is null;

create index if not exists idx_competitors_user_status
  on competitors(user_id, status, updated_at desc)
  where deleted_at is null;

create unique index if not exists uniq_competitors_user_name_active
  on competitors(user_id, lower(name))
  where deleted_at is null and status in ('active', 'paused');

create unique index if not exists uniq_watchlist_competitors_active
  on watchlist_competitors(watchlist_id, competitor_id)
  where deleted_at is null and status in ('active', 'paused');

create index if not exists idx_competitor_sources_competitor
  on competitor_sources(competitor_id, status)
  where deleted_at is null;

create unique index if not exists uniq_competitor_sources_active
  on competitor_sources(competitor_id, lower(source_url), source_type)
  where deleted_at is null and status in ('active', 'paused');

create index if not exists idx_monitoring_jobs_status_schedule
  on monitoring_jobs(status, scheduled_for, created_at desc);

create unique index if not exists uniq_monitoring_jobs_lock_active
  on monitoring_jobs(job_lock_key)
  where job_lock_key is not null and status in ('pending', 'running');

create unique index if not exists uniq_monitoring_runs_idempotency
  on monitoring_runs(idempotency_key);

create index if not exists idx_monitoring_runs_user_created
  on monitoring_runs(user_id, created_at desc);

create index if not exists idx_monitoring_runs_job_status
  on monitoring_runs(monitoring_job_id, status, started_at desc);

create index if not exists idx_competitor_snapshots_source_captured
  on competitor_snapshots(competitor_source_id, captured_at desc);

create unique index if not exists uniq_competitor_snapshots_input
  on competitor_snapshots(competitor_source_id, snapshot_version, input_hash);

create index if not exists idx_competitor_changes_competitor_detected
  on competitor_changes(competitor_id, detected_at desc)
  where deleted_at is null;

create unique index if not exists uniq_competitor_changes_hash_active
  on competitor_changes(competitor_id, competitor_source_id, change_hash)
  where deleted_at is null and status in ('active', 'dismissed');

create index if not exists idx_competitive_reports_user_status
  on competitive_research_reports(user_id, status, updated_at desc)
  where deleted_at is null;

create index if not exists idx_competitive_report_versions_report_created
  on competitive_research_report_versions(report_id, created_at desc);

drop trigger if exists trg_watchlists_updated_at on watchlists;
create trigger trg_watchlists_updated_at
  before update on watchlists
  for each row
  execute function set_updated_at();

drop trigger if exists trg_watchlist_keywords_updated_at on watchlist_keywords;
create trigger trg_watchlist_keywords_updated_at
  before update on watchlist_keywords
  for each row
  execute function set_updated_at();

drop trigger if exists trg_watchlist_sources_updated_at on watchlist_sources;
create trigger trg_watchlist_sources_updated_at
  before update on watchlist_sources
  for each row
  execute function set_updated_at();

drop trigger if exists trg_competitors_updated_at on competitors;
create trigger trg_competitors_updated_at
  before update on competitors
  for each row
  execute function set_updated_at();

drop trigger if exists trg_watchlist_competitors_updated_at on watchlist_competitors;
create trigger trg_watchlist_competitors_updated_at
  before update on watchlist_competitors
  for each row
  execute function set_updated_at();

drop trigger if exists trg_competitor_sources_updated_at on competitor_sources;
create trigger trg_competitor_sources_updated_at
  before update on competitor_sources
  for each row
  execute function set_updated_at();

drop trigger if exists trg_monitoring_jobs_updated_at on monitoring_jobs;
create trigger trg_monitoring_jobs_updated_at
  before update on monitoring_jobs
  for each row
  execute function set_updated_at();

drop trigger if exists trg_monitoring_runs_updated_at on monitoring_runs;
create trigger trg_monitoring_runs_updated_at
  before update on monitoring_runs
  for each row
  execute function set_updated_at();

drop trigger if exists trg_competitor_changes_updated_at on competitor_changes;
create trigger trg_competitor_changes_updated_at
  before update on competitor_changes
  for each row
  execute function set_updated_at();

drop trigger if exists trg_competitive_reports_updated_at on competitive_research_reports;
create trigger trg_competitive_reports_updated_at
  before update on competitive_research_reports
  for each row
  execute function set_updated_at();

alter table watchlists enable row level security;
alter table watchlist_keywords enable row level security;
alter table watchlist_sources enable row level security;
alter table competitors enable row level security;
alter table watchlist_competitors enable row level security;
alter table competitor_sources enable row level security;
alter table monitoring_jobs enable row level security;
alter table monitoring_runs enable row level security;
alter table competitor_snapshots enable row level security;
alter table competitor_changes enable row level security;
alter table competitive_research_reports enable row level security;
alter table competitive_research_report_versions enable row level security;

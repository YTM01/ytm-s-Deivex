-- ============================================================================
-- YTM VEILLE - Content Studio
-- Generation-centric content assets with prompt/version history.
-- ============================================================================

create table if not exists content_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  source_type text not null check (source_type in ('trend', 'opportunity')),
  trend_id uuid null references trends(id) on delete set null,
  opportunity_id uuid null,
  format text not null check (
    format in ('linkedin_post', 'x_thread', 'hooks', 'summary', 'script', 'cta')
  ),
  status text not null default 'draft'
    check (status in ('draft', 'generated', 'failed', 'archived')),
  title text not null,
  latest_version_id uuid null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (source_type = 'trend' and trend_id is not null)
    or
    (source_type = 'opportunity' and opportunity_id is not null)
  )
);

create table if not exists content_asset_versions (
  id uuid primary key default gen_random_uuid(),
  content_asset_id uuid not null references content_assets(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  status text not null default 'pending'
    check (status in ('pending', 'generated', 'failed')),
  generation_version text not null,
  prompt_version text not null,
  input_hash text not null,
  model text not null,
  provider text not null,
  language text not null default 'fr',
  output jsonb not null default '{}',
  raw_output text null,
  error_message text null,
  generation_metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (content_asset_id, version_number)
);

alter table content_assets
  drop constraint if exists fk_content_assets_latest_version;

alter table content_assets
  add constraint fk_content_assets_latest_version
  foreign key (latest_version_id)
  references content_asset_versions(id)
  on delete set null;

create index if not exists idx_content_assets_user_updated
  on content_assets(user_id, updated_at desc);

create index if not exists idx_content_assets_source
  on content_assets(source_type, trend_id, opportunity_id);

create index if not exists idx_content_assets_format_status
  on content_assets(format, status);

create index if not exists idx_content_asset_versions_asset_created
  on content_asset_versions(content_asset_id, created_at desc);

create unique index if not exists uniq_content_asset_versions_input_hash
  on content_asset_versions(content_asset_id, input_hash)
  where status in ('pending', 'generated');

drop trigger if exists trg_content_assets_updated_at on content_assets;
create trigger trg_content_assets_updated_at
  before update on content_assets
  for each row
  execute function set_updated_at();

alter table content_assets enable row level security;
alter table content_asset_versions enable row level security;

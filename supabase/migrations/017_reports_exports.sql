-- ============================================================================
-- YTM VEILLE - Reports & Exports
-- Passive Activation bounded context for versioned strategic reports.
-- No report_sections table in MVP: section structure is stored in
-- reports.sections_metadata.
-- ============================================================================

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  title text not null,
  report_type text not null
    check (report_type in ('executive', 'investor', 'client', 'market', 'project', 'competitive')),
  status text not null default 'draft'
    check (status in ('draft', 'generated', 'failed', 'archived')),
  latest_version_id uuid null,
  source_snapshot jsonb not null default '{}',
  sections_metadata jsonb not null default '{}',
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists report_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  report_id uuid not null references reports(id) on delete cascade,
  version_number integer not null,
  status text not null default 'generated'
    check (status in ('pending', 'generated', 'failed')),
  generation_version text not null,
  prompt_version text not null,
  input_hash text not null,
  rendered_markdown text not null,
  rendered_html text null,
  report_snapshot jsonb not null default '{}',
  generation_metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (report_id, version_number)
);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'fk_reports_latest_version'
  ) then
    alter table reports
      add constraint fk_reports_latest_version
      foreign key (latest_version_id)
      references report_versions(id)
      on delete set null;
  end if;
end $$;

create table if not exists report_exports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  report_id uuid not null references reports(id) on delete cascade,
  report_version_id uuid null references report_versions(id) on delete set null,
  export_type text not null check (export_type in ('pdf', 'markdown', 'notion')),
  status text not null default 'pending'
    check (status in ('pending', 'exported', 'failed')),
  filename text not null,
  content_type text not null,
  byte_size integer null,
  provider text not null default 'internal',
  provider_response jsonb not null default '{}',
  error_message text null,
  metadata jsonb not null default '{}',
  exported_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_user_status
  on reports(user_id, status, updated_at desc)
  where deleted_at is null;

create index if not exists idx_reports_user_type
  on reports(user_id, report_type, updated_at desc)
  where deleted_at is null;

create index if not exists idx_report_versions_report_created
  on report_versions(report_id, created_at desc);

create index if not exists idx_report_versions_input_hash
  on report_versions(input_hash);

create index if not exists idx_report_exports_report_created
  on report_exports(report_id, created_at desc);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_reports_updated_at'
  ) then
    create trigger trg_reports_updated_at
      before update on reports
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_report_exports_updated_at'
  ) then
    create trigger trg_report_exports_updated_at
      before update on report_exports
      for each row
      execute function set_updated_at();
  end if;
end $$;

alter table reports enable row level security;
alter table report_versions enable row level security;
alter table report_exports enable row level security;

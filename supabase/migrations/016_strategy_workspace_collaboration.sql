-- ============================================================================
-- YTM VEILLE - Strategy Workspace Collaboration
-- Additive-only foundation for project linking, comments, assignments and
-- workspace deliverables. Existing strategic tables are created only if missing
-- and only extended with additive columns.
-- ============================================================================

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  name text not null,
  description text null,
  sector text null,
  target_audience text null,
  status text not null default 'draft'
    check (status in ('draft', 'active', 'completed', 'archived')),
  maturity_score integer not null default 0
    check (maturity_score >= 0 and maturity_score <= 100),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

alter table projects add column if not exists workspace_id uuid null;
alter table projects add column if not exists metadata jsonb not null default '{}';
alter table projects add column if not exists deleted_at timestamptz null;

create table if not exists agent_conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  project_id uuid not null references projects(id) on delete cascade,
  agent_type text not null,
  messages jsonb not null default '[]',
  deliverables jsonb not null default '[]',
  setup_data jsonb not null default '{}',
  selected_trends text[] not null default '{}',
  status text not null default 'active'
    check (status in ('active', 'completed', 'archived')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  unique (project_id, agent_type)
);

alter table agent_conversations add column if not exists workspace_id uuid null;
alter table agent_conversations add column if not exists user_id uuid null;
alter table agent_conversations add column if not exists metadata jsonb not null default '{}';
alter table agent_conversations add column if not exists deleted_at timestamptz null;

create table if not exists project_deliverables (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid null,
  project_id uuid not null references projects(id) on delete cascade,
  agent_type text not null,
  title text not null,
  content text not null,
  type text not null default 'report'
    check (type in ('report', 'canvas', 'calendar', 'matrix', 'brief')),
  status text not null default 'active'
    check (status in ('active', 'archived')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

alter table project_deliverables add column if not exists workspace_id uuid null;
alter table project_deliverables add column if not exists user_id uuid null;
alter table project_deliverables add column if not exists status text not null default 'active';
alter table project_deliverables add column if not exists metadata jsonb not null default '{}';
alter table project_deliverables add column if not exists updated_at timestamptz not null default now();
alter table project_deliverables add column if not exists deleted_at timestamptz null;

create table if not exists project_source_links (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  project_id uuid not null references projects(id) on delete cascade,
  source_type text not null check (source_type in ('trend', 'opportunity')),
  source_id uuid not null,
  link_type text not null default 'source'
    check (link_type in ('source', 'inspiration', 'evidence', 'action')),
  source_snapshot jsonb not null default '{}',
  status text not null default 'active'
    check (status in ('active', 'archived')),
  linked_by uuid not null,
  linked_at timestamptz not null default now(),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists project_comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  project_id uuid not null references projects(id) on delete cascade,
  target_type text not null default 'project'
    check (target_type in ('project', 'source_link', 'assignment', 'deliverable')),
  target_id uuid null,
  parent_comment_id uuid null references project_comments(id) on delete cascade,
  comment_type text not null default 'note'
    check (comment_type in ('note', 'decision', 'risk', 'next_step', 'feedback')),
  body text not null,
  status text not null default 'active'
    check (status in ('active', 'resolved', 'archived')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists project_assignments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  project_id uuid not null references projects(id) on delete cascade,
  source_link_id uuid null references project_source_links(id) on delete set null,
  deliverable_id uuid null references project_deliverables(id) on delete set null,
  title text not null,
  description text null,
  assignee_id uuid null,
  assignee_email text null,
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'done', 'blocked', 'archived')),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high')),
  due_at timestamptz null,
  completed_at timestamptz null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_projects_user_status
  on projects(user_id, status, updated_at desc)
  where deleted_at is null;

create index if not exists idx_agent_conversations_project
  on agent_conversations(project_id, agent_type)
  where deleted_at is null;

create index if not exists idx_project_deliverables_project_created
  on project_deliverables(project_id, created_at desc)
  where deleted_at is null;

create index if not exists idx_project_source_links_project
  on project_source_links(project_id, source_type, linked_at desc)
  where deleted_at is null;

create unique index if not exists uniq_project_source_links_active
  on project_source_links(project_id, source_type, source_id)
  where deleted_at is null and status = 'active';

create index if not exists idx_project_comments_project_created
  on project_comments(project_id, created_at desc)
  where deleted_at is null;

create index if not exists idx_project_comments_target
  on project_comments(target_type, target_id, created_at desc)
  where deleted_at is null;

create index if not exists idx_project_assignments_project_status
  on project_assignments(project_id, status, due_at)
  where deleted_at is null;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_projects_updated_at'
  ) then
    create trigger trg_projects_updated_at
      before update on projects
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_agent_conversations_updated_at'
  ) then
    create trigger trg_agent_conversations_updated_at
      before update on agent_conversations
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_project_deliverables_updated_at'
  ) then
    create trigger trg_project_deliverables_updated_at
      before update on project_deliverables
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_project_source_links_updated_at'
  ) then
    create trigger trg_project_source_links_updated_at
      before update on project_source_links
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_project_comments_updated_at'
  ) then
    create trigger trg_project_comments_updated_at
      before update on project_comments
      for each row
      execute function set_updated_at();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_project_assignments_updated_at'
  ) then
    create trigger trg_project_assignments_updated_at
      before update on project_assignments
      for each row
      execute function set_updated_at();
  end if;
end $$;

alter table project_source_links enable row level security;
alter table project_comments enable row level security;
alter table project_assignments enable row level security;

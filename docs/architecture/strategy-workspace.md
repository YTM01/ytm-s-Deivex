# Strategy Workspace

## Role

Strategy Workspace is the collaboration layer for strategic projects. It links
existing product signals to projects without changing the source domains.

The bounded context owns:

- project source links
- project comments
- project assignments
- project deliverable API access

It does not own:

- trends
- opportunities
- newsletters
- agents
- Today Brief
- Content Studio

## Architecture Rules

- All server modules live in `src/server/domains/strategy-workspace`.
- Server modules are `server-only`.
- API routes are App Router routes under `src/app/api/strategy`.
- All API responses are JSON envelopes: `{ data, error }`.
- Validation happens with Zod before database writes.
- Events are emitted only through `safeEmitEvent`.
- Source domains are read-only. A project link stores a rendering snapshot, but
  `trend_id` or `opportunity_id` remains the source reference.

## Database

Migration `016_strategy_workspace_collaboration.sql` is additive-only.

Existing strategic tables are created with `create table if not exists` for
fresh environments and only extended with additive columns:

- `projects`
- `agent_conversations`
- `project_deliverables`

New collaboration tables:

- `project_source_links`
- `project_comments`
- `project_assignments`

Important fields:

- `project_source_links.linked_by`
- `project_source_links.linked_at`
- `project_comments.comment_type`
- `workspace_id` and `user_id` for multi-tenant readiness
- `deleted_at` for soft archive semantics

## Data Flow

```txt
trend/opportunity detail
  -> AddToProjectButton
  -> POST /api/strategy/projects/:id/links
  -> project_source_links with source_snapshot
  -> project dashboard collaboration panel
```

Comments and assignments follow the same project-scoped API boundary:

```txt
project dashboard
  -> comments / assignments forms
  -> /api/strategy/projects/:id/*
  -> project_comments / project_assignments
```

## Non-Regression Guarantees

- `/api/trends` is untouched.
- Existing dashboard data remains sourced from the current tables.
- Newsletter, analyzer, writer, Today Brief, Content Studio and Opportunities
  are not modified as source systems.
- The Strategy Workspace can read trends and opportunities only to create
  snapshots for links.
- Existing strategic UI remains usable if the new collaboration tables are empty.

## Future Extensions

- Team-level workspaces and RBAC through `workspace_id`.
- Comments on specific deliverables or source links.
- Assignment ownership by team members.
- Smart Alerts integration through a future event subscription:
  `watchlists -> alerts -> strategy assignment`.
- Real-time project activity feed using event projection, without changing the
  source domains.

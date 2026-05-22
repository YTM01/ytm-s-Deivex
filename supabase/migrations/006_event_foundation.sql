-- YTM VEILLE - Passive event foundation
-- This migration introduces a neutral append-only event log for analytics,
-- billing, auditability, queue orchestration, and future observability.

CREATE TABLE IF NOT EXISTS events (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL,
  version        INTEGER NOT NULL DEFAULT 1,
  occurred_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  workspace_id   UUID NULL,
  user_id        UUID NULL,
  actor_type     TEXT NOT NULL,
  actor_id       UUID NULL,
  correlation_id UUID NOT NULL,
  causation_id   UUID NULL,
  source         TEXT NOT NULL,
  payload        JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata       JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE events IS 'Append-only event log for analytics, billing, auditability, and future queue orchestration';
COMMENT ON COLUMN events.name IS 'Event name using domain.entity.action convention, for example agent.run.completed';
COMMENT ON COLUMN events.version IS 'Event schema version';
COMMENT ON COLUMN events.workspace_id IS 'Future multi-tenant workspace boundary. Nullable until workspace model is introduced';
COMMENT ON COLUMN events.user_id IS 'User associated with the event when available';
COMMENT ON COLUMN events.actor_type IS 'Actor category: system, user, admin, agent, or service';
COMMENT ON COLUMN events.actor_id IS 'Actor UUID when available';
COMMENT ON COLUMN events.correlation_id IS 'Stable trace identifier connecting API calls, agent runs, jobs, and events';
COMMENT ON COLUMN events.causation_id IS 'Optional parent event or operation identifier';
COMMENT ON COLUMN events.source IS 'Emitter source, for example api.newsletters.send or agent.writer';
COMMENT ON COLUMN events.payload IS 'Validated event payload. Must not contain secrets or raw provider credentials';
COMMENT ON COLUMN events.metadata IS 'Operational metadata. Must be sanitized before persistence';

CREATE INDEX IF NOT EXISTS idx_events_workspace_occurred_at
  ON events (workspace_id, occurred_at DESC)
  WHERE workspace_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_events_user_occurred_at
  ON events (user_id, occurred_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_events_name_occurred_at
  ON events (name, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_events_correlation_id
  ON events (correlation_id);

CREATE INDEX IF NOT EXISTS idx_events_causation_id
  ON events (causation_id)
  WHERE causation_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_events_created_at
  ON events (created_at DESC);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- No permissive anon/authenticated policy is intentionally created here.
-- Server-side event writes use the Supabase service role, which bypasses RLS.
-- Future admin/RBAC policies should be added only after workspace ownership
-- and admin claims are stable.


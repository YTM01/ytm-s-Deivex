-- YTM VEILLE - Trends Engine V2 passive foundation
-- This migration introduces passive, historized, score-driven trend artifacts.
-- It does not modify the existing trends table, analyzer, dashboard, newsletters, or writer.

CREATE TABLE IF NOT EXISTS signal_clusters (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id   UUID NULL,
  user_id        UUID NULL,
  cluster_key    TEXT NOT NULL,
  cluster_hash   TEXT NOT NULL,
  input_hash     TEXT NOT NULL,
  title          TEXT NOT NULL,
  summary        TEXT NULL,
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'merged', 'archived', 'error')),
  signal_count   INTEGER NOT NULL DEFAULT 0 CHECK (signal_count >= 0),
  first_seen_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata       JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE signal_clusters IS 'Passive Trends Engine V2 clusters built from normalized signals';
COMMENT ON COLUMN signal_clusters.input_hash IS 'Deterministic hash of clustering inputs and algorithm version';

CREATE UNIQUE INDEX IF NOT EXISTS idx_signal_clusters_hash_active
  ON signal_clusters (cluster_hash)
  WHERE status IN ('active', 'merged');

CREATE INDEX IF NOT EXISTS idx_signal_clusters_workspace_last_seen
  ON signal_clusters (workspace_id, last_seen_at DESC)
  WHERE workspace_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_signal_clusters_user_last_seen
  ON signal_clusters (user_id, last_seen_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_signal_clusters_status_last_seen
  ON signal_clusters (status, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS signal_cluster_memberships (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id        UUID NULL,
  user_id             UUID NULL,
  signal_cluster_id   UUID NOT NULL REFERENCES signal_clusters(id) ON DELETE CASCADE,
  signal_id           UUID NOT NULL REFERENCES signals(id) ON DELETE CASCADE,
  membership_version  TEXT NOT NULL,
  input_hash          TEXT NOT NULL,
  membership_score    NUMERIC(5,4) NOT NULL DEFAULT 0 CHECK (membership_score >= 0 AND membership_score <= 1),
  reason_codes        TEXT[] NOT NULL DEFAULT '{}',
  metadata            JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE signal_cluster_memberships IS 'Historized signal-to-cluster membership decisions for Trends Engine V2';
COMMENT ON COLUMN signal_cluster_memberships.input_hash IS 'Deterministic hash of membership inputs and algorithm version';

CREATE UNIQUE INDEX IF NOT EXISTS idx_signal_cluster_memberships_unique_version
  ON signal_cluster_memberships (signal_id, signal_cluster_id, membership_version);

CREATE INDEX IF NOT EXISTS idx_signal_cluster_memberships_cluster
  ON signal_cluster_memberships (signal_cluster_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_signal_cluster_memberships_signal
  ON signal_cluster_memberships (signal_id, created_at DESC);

CREATE TABLE IF NOT EXISTS trend_snapshots (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id       UUID NULL,
  user_id            UUID NULL,
  signal_cluster_id  UUID NOT NULL REFERENCES signal_clusters(id) ON DELETE CASCADE,
  snapshot_version   TEXT NOT NULL,
  input_hash         TEXT NOT NULL,
  snapshot_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  title              TEXT NOT NULL,
  summary            TEXT NOT NULL,
  category           TEXT NULL,
  signal_count       INTEGER NOT NULL DEFAULT 0 CHECK (signal_count >= 0),
  source_count       INTEGER NOT NULL DEFAULT 0 CHECK (source_count >= 0),
  first_seen_at      TIMESTAMPTZ NOT NULL,
  last_seen_at       TIMESTAMPTZ NOT NULL,
  status             TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'stale', 'archived', 'error')),
  metadata           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE trend_snapshots IS 'Immutable passive trend snapshots produced by Trends Engine V2';
COMMENT ON COLUMN trend_snapshots.input_hash IS 'Deterministic hash of snapshot inputs and snapshot version';

CREATE UNIQUE INDEX IF NOT EXISTS idx_trend_snapshots_cluster_version_hash
  ON trend_snapshots (signal_cluster_id, snapshot_version, input_hash);

CREATE INDEX IF NOT EXISTS idx_trend_snapshots_workspace_date
  ON trend_snapshots (workspace_id, snapshot_date DESC)
  WHERE workspace_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_trend_snapshots_cluster_date
  ON trend_snapshots (signal_cluster_id, snapshot_date DESC);

CREATE INDEX IF NOT EXISTS idx_trend_snapshots_status_date
  ON trend_snapshots (status, snapshot_date DESC);

CREATE TABLE IF NOT EXISTS trend_scores (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id       UUID NULL,
  user_id            UUID NULL,
  trend_snapshot_id  UUID NOT NULL REFERENCES trend_snapshots(id) ON DELETE CASCADE,
  score_name         TEXT NOT NULL,
  score_version      TEXT NOT NULL,
  input_hash         TEXT NOT NULL,
  score_value        NUMERIC(6,4) NOT NULL CHECK (score_value >= 0 AND score_value <= 1),
  factors            JSONB NOT NULL DEFAULT '{}'::jsonb,
  weights            JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason_codes       TEXT[] NOT NULL DEFAULT '{}',
  explanation        JSONB NOT NULL DEFAULT '{}'::jsonb,
  computed_by        TEXT NOT NULL DEFAULT 'trends-v2.deterministic',
  computed_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE trend_scores IS 'Immutable deterministic score history for Trends Engine V2 snapshots';
COMMENT ON COLUMN trend_scores.input_hash IS 'Deterministic hash of score inputs and scoring version';
COMMENT ON COLUMN trend_scores.factors IS 'Structured scoring factors used to explain the score';
COMMENT ON COLUMN trend_scores.weights IS 'Versioned scoring weights used by deterministic scoring code';

CREATE UNIQUE INDEX IF NOT EXISTS idx_trend_scores_snapshot_name_version_hash
  ON trend_scores (trend_snapshot_id, score_name, score_version, input_hash);

CREATE INDEX IF NOT EXISTS idx_trend_scores_workspace_computed_at
  ON trend_scores (workspace_id, computed_at DESC)
  WHERE workspace_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_trend_scores_name_value
  ON trend_scores (score_name, score_value DESC);

CREATE TABLE IF NOT EXISTS trend_lifecycle_events (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id       UUID NULL,
  user_id            UUID NULL,
  trend_snapshot_id  UUID NOT NULL REFERENCES trend_snapshots(id) ON DELETE CASCADE,
  event_type         TEXT NOT NULL CHECK (event_type IN ('created', 'scored', 'stale', 'archived', 'reactivated')),
  from_status        TEXT NULL,
  to_status          TEXT NOT NULL,
  input_hash         TEXT NOT NULL,
  reason             TEXT NOT NULL,
  metadata           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE trend_lifecycle_events IS 'Passive lifecycle history for Trends Engine V2 snapshots';
COMMENT ON COLUMN trend_lifecycle_events.input_hash IS 'Deterministic hash of lifecycle event inputs';

CREATE INDEX IF NOT EXISTS idx_trend_lifecycle_events_snapshot
  ON trend_lifecycle_events (trend_snapshot_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_trend_lifecycle_events_type_created_at
  ON trend_lifecycle_events (event_type, created_at DESC);

CREATE OR REPLACE FUNCTION fn_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_signal_clusters_updated_at ON signal_clusters;
CREATE TRIGGER trg_signal_clusters_updated_at
  BEFORE UPDATE ON signal_clusters
  FOR EACH ROW
  EXECUTE FUNCTION fn_touch_updated_at();

ALTER TABLE signal_clusters ENABLE ROW LEVEL SECURITY;
ALTER TABLE signal_cluster_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE trend_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE trend_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE trend_lifecycle_events ENABLE ROW LEVEL SECURITY;

-- No permissive anon/authenticated policies are intentionally created here.
-- Server-side writes use Supabase service role, which bypasses RLS.
-- Future policies should be added only after workspace ownership and RBAC are stable.

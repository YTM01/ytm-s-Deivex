-- YTM VEILLE - Shadow ingestion pipeline
-- Passive foundation for source output -> raw_items -> signals -> future trends v2.
-- This migration does not change the current trends/newsletters/agents pipeline.

CREATE TABLE IF NOT EXISTS raw_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id    UUID NULL,
  user_id         UUID NULL,
  source_id       UUID NULL REFERENCES sources(id) ON DELETE SET NULL,
  agent_run_id    UUID NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  prompt_version  TEXT NOT NULL,
  source_type     TEXT NOT NULL CHECK (source_type IN ('web', 'social', 'rss', 'api')),
  provider        TEXT NOT NULL,
  external_id     TEXT NULL,
  url             TEXT NULL,
  title           TEXT NULL,
  content         TEXT NOT NULL,
  summary         TEXT NULL,
  language        TEXT NULL,
  author          TEXT NULL,
  published_at    TIMESTAMPTZ NULL,
  collected_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  content_hash    TEXT NOT NULL,
  canonical_hash  TEXT NOT NULL,
  raw_payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'duplicate', 'rejected', 'error')),
  duplicate_of    UUID NULL REFERENCES raw_items(id) ON DELETE SET NULL,
  error_message   TEXT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE raw_items IS 'Shadow-mode normalized raw source outputs collected before signal extraction';
COMMENT ON COLUMN raw_items.workspace_id IS 'Future multi-tenant workspace boundary. Nullable until workspace model is introduced';
COMMENT ON COLUMN raw_items.user_id IS 'Future owner/user boundary. Nullable for system and public-source ingestion';
COMMENT ON COLUMN raw_items.agent_run_id IS 'Agent run that collected or produced this item. Required for traceability';
COMMENT ON COLUMN raw_items.prompt_version IS 'Prompt or deterministic pipeline version that produced this item';
COMMENT ON COLUMN raw_items.content_hash IS 'Hash of normalized content for exact-ish duplicate detection';
COMMENT ON COLUMN raw_items.canonical_hash IS 'Hash of canonical source identity used for idempotent writes';
COMMENT ON COLUMN raw_items.status IS 'Shadow lifecycle status. rejected/error rows do not block future valid inserts';

CREATE UNIQUE INDEX IF NOT EXISTS idx_raw_items_canonical_hash_active
  ON raw_items (canonical_hash)
  WHERE status IN ('active', 'duplicate');

CREATE UNIQUE INDEX IF NOT EXISTS idx_raw_items_source_external_id_active
  ON raw_items (source_id, external_id)
  WHERE external_id IS NOT NULL AND status IN ('active', 'duplicate');

CREATE INDEX IF NOT EXISTS idx_raw_items_workspace_collected_at
  ON raw_items (workspace_id, collected_at DESC)
  WHERE workspace_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_raw_items_user_collected_at
  ON raw_items (user_id, collected_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_raw_items_agent_run_id
  ON raw_items (agent_run_id);

CREATE INDEX IF NOT EXISTS idx_raw_items_source_id
  ON raw_items (source_id)
  WHERE source_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_raw_items_source_type_collected_at
  ON raw_items (source_type, collected_at DESC);

CREATE INDEX IF NOT EXISTS idx_raw_items_status_collected_at
  ON raw_items (status, collected_at DESC);

CREATE INDEX IF NOT EXISTS idx_raw_items_content_hash
  ON raw_items (content_hash);

CREATE TABLE IF NOT EXISTS signals (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id      UUID NULL,
  user_id           UUID NULL,
  raw_item_id       UUID NOT NULL REFERENCES raw_items(id) ON DELETE CASCADE,
  agent_run_id      UUID NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  prompt_version    TEXT NOT NULL,
  signal_type       TEXT NOT NULL CHECK (
    signal_type IN (
      'trend_candidate',
      'market_signal',
      'product_signal',
      'social_signal',
      'competitor_signal',
      'funding_signal',
      'regulatory_signal',
      'technology_signal',
      'content_signal',
      'other'
    )
  ),
  title             TEXT NOT NULL,
  summary           TEXT NOT NULL,
  normalized_text   TEXT NOT NULL,
  category          TEXT NULL,
  entities          JSONB NOT NULL DEFAULT '[]'::jsonb,
  keywords          TEXT[] NOT NULL DEFAULT '{}',
  source_metadata   JSONB NOT NULL DEFAULT '{}'::jsonb,
  confidence_score  NUMERIC(5,4) NOT NULL DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 1),
  relevance_score   NUMERIC(5,4) NOT NULL DEFAULT 0 CHECK (relevance_score >= 0 AND relevance_score <= 1),
  novelty_score     NUMERIC(5,4) NOT NULL DEFAULT 0 CHECK (novelty_score >= 0 AND novelty_score <= 1),
  dedup_hash        TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'duplicate', 'rejected', 'error')),
  duplicate_of      UUID NULL REFERENCES signals(id) ON DELETE SET NULL,
  error_message     TEXT NULL,
  scored_at         TIMESTAMPTZ NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE signals IS 'Shadow-mode normalized strategic signals extracted from raw_items';
COMMENT ON COLUMN signals.workspace_id IS 'Future multi-tenant workspace boundary. Nullable until workspace model is introduced';
COMMENT ON COLUMN signals.user_id IS 'Future owner/user boundary. Nullable for system and public-source ingestion';
COMMENT ON COLUMN signals.raw_item_id IS 'Raw source item from which this signal was extracted';
COMMENT ON COLUMN signals.agent_run_id IS 'Agent run that collected or produced this signal. Required for traceability';
COMMENT ON COLUMN signals.prompt_version IS 'Prompt or deterministic pipeline version that produced this signal';
COMMENT ON COLUMN signals.dedup_hash IS 'Hash of normalized signal identity used for idempotent writes';
COMMENT ON COLUMN signals.status IS 'Shadow lifecycle status. rejected/error rows do not block future valid inserts';

CREATE UNIQUE INDEX IF NOT EXISTS idx_signals_dedup_hash_active
  ON signals (dedup_hash)
  WHERE status IN ('active', 'duplicate');

CREATE INDEX IF NOT EXISTS idx_signals_workspace_created_at
  ON signals (workspace_id, created_at DESC)
  WHERE workspace_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_signals_user_created_at
  ON signals (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_signals_raw_item_id
  ON signals (raw_item_id);

CREATE INDEX IF NOT EXISTS idx_signals_agent_run_id
  ON signals (agent_run_id);

CREATE INDEX IF NOT EXISTS idx_signals_type_status_created_at
  ON signals (signal_type, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_signals_confidence_score
  ON signals (confidence_score DESC);

CREATE INDEX IF NOT EXISTS idx_signals_relevance_score
  ON signals (relevance_score DESC);

CREATE INDEX IF NOT EXISTS idx_signals_novelty_score
  ON signals (novelty_score DESC);

CREATE OR REPLACE FUNCTION fn_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_raw_items_updated_at ON raw_items;
CREATE TRIGGER trg_raw_items_updated_at
  BEFORE UPDATE ON raw_items
  FOR EACH ROW
  EXECUTE FUNCTION fn_touch_updated_at();

DROP TRIGGER IF EXISTS trg_signals_updated_at ON signals;
CREATE TRIGGER trg_signals_updated_at
  BEFORE UPDATE ON signals
  FOR EACH ROW
  EXECUTE FUNCTION fn_touch_updated_at();

ALTER TABLE raw_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE signals ENABLE ROW LEVEL SECURITY;

-- No permissive anon/authenticated policies are intentionally created here.
-- Shadow ingestion writes use Supabase service role, which bypasses RLS.
-- Future policies should be added only after workspace ownership and RBAC
-- rules are stable.

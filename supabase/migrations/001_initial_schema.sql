-- ═══════════════════════════════════════════════════════════════
-- YTM VEILLE — Schema initial
-- PostgreSQL 15+ / Supabase
-- Pas de RLS (app sans auth utilisateur)
-- ═══════════════════════════════════════════════════════════════

-- ─── ENUMS ──────────────────────────────────────────────────

CREATE TYPE trend_category AS ENUM (
  'ai',
  'business_us',
  'emerging_trend',
  'marketing_growth',
  'productivity_tools',
  'ecommerce_retail',
  'finance_fintech',
  'creators_content'
);

CREATE TYPE trend_status AS ENUM (
  'new',
  'reviewed',
  'archived'
);

CREATE TYPE agent_type AS ENUM (
  'web_research',
  'social_research',
  'analysis',
  'writing',
  'orchestrator'
);

CREATE TYPE run_status AS ENUM (
  'pending',
  'running',
  'success',
  'error'
);

CREATE TYPE source_type AS ENUM (
  'web',
  'social',
  'rss'
);

CREATE TYPE newsletter_status AS ENUM (
  'draft',
  'ready',
  'sent',
  'failed'
);

-- ─── TABLE: trends ──────────────────────────────────────────

CREATE TABLE trends (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title             TEXT NOT NULL,
  summary           TEXT NOT NULL,
  full_analysis     TEXT,
  category          trend_category NOT NULL,
  score_pertinence  INTEGER DEFAULT 0 CHECK (score_pertinence >= 0 AND score_pertinence <= 100),
  france_score      INTEGER DEFAULT 0 CHECK (france_score >= 0 AND france_score <= 100),
  sources           JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags              TEXT[] NOT NULL DEFAULT '{}',
  status            trend_status NOT NULL DEFAULT 'new',
  detected_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE trends IS 'Tendances détectées par les agents de veille';
COMMENT ON COLUMN trends.score_pertinence IS 'Score de pertinence globale (0-100)';
COMMENT ON COLUMN trends.france_score IS 'Score de pertinence pour le marché FR (0-100)';
COMMENT ON COLUMN trends.sources IS 'Array JSON: [{url, title, source_name}]';

CREATE INDEX idx_trends_category ON trends (category);
CREATE INDEX idx_trends_status ON trends (status);
CREATE INDEX idx_trends_detected_at ON trends (detected_at DESC);
CREATE INDEX idx_trends_score_pertinence ON trends (score_pertinence DESC);
CREATE INDEX idx_trends_france_score ON trends (france_score DESC);

-- ─── TABLE: newsletters ─────────────────────────────────────

CREATE TABLE newsletters (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title             TEXT NOT NULL,
  summary           TEXT,
  html_content      TEXT NOT NULL,
  markdown_content  TEXT,
  trend_ids         UUID[] NOT NULL DEFAULT '{}',
  status            newsletter_status NOT NULL DEFAULT 'draft',
  sent_at           TIMESTAMPTZ,
  sent_to           TEXT[],
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE newsletters IS 'Newsletters générées par l''agent writer';
COMMENT ON COLUMN newsletters.trend_ids IS 'UUIDs des tendances incluses dans cette newsletter';
COMMENT ON COLUMN newsletters.sent_to IS 'Adresses email des destinataires';

CREATE INDEX idx_newsletters_status ON newsletters (status);
CREATE INDEX idx_newsletters_created_at ON newsletters (created_at DESC);

-- ─── TABLE: sources ─────────────────────────────────────────

CREATE TABLE sources (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  url             TEXT NOT NULL UNIQUE,
  type            source_type NOT NULL,
  scrape_config   JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  last_scraped_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE sources IS 'Sources de veille (sites web, Reddit, RSS)';
COMMENT ON COLUMN sources.scrape_config IS 'Config de scraping: {frequency_hours, selectors, headers, ...}';

CREATE INDEX idx_sources_type ON sources (type);
CREATE INDEX idx_sources_is_active ON sources (is_active) WHERE is_active = true;

-- ─── TABLE: agent_runs ──────────────────────────────────────

CREATE TABLE agent_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_type      agent_type NOT NULL,
  status          run_status NOT NULL DEFAULT 'pending',
  duration_ms     INTEGER,
  result_data     JSONB,
  error_message   TEXT,
  parent_run_id   UUID REFERENCES agent_runs(id) ON DELETE SET NULL,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at    TIMESTAMPTZ
);

COMMENT ON TABLE agent_runs IS 'Logs d''exécution des agents du pipeline';
COMMENT ON COLUMN agent_runs.parent_run_id IS 'Référence au run orchestrateur parent pour grouper les sous-runs';
COMMENT ON COLUMN agent_runs.result_data IS 'Données de résultat: {items_found, trends_created, ...}';

CREATE INDEX idx_agent_runs_agent_type ON agent_runs (agent_type);
CREATE INDEX idx_agent_runs_status ON agent_runs (status);
CREATE INDEX idx_agent_runs_parent_run_id ON agent_runs (parent_run_id);
CREATE INDEX idx_agent_runs_started_at ON agent_runs (started_at DESC);

-- ─── FONCTIONS UTILITAIRES ──────────────────────────────────

-- Fonction pour mettre à jour automatiquement completed_at + duration_ms
CREATE OR REPLACE FUNCTION fn_complete_agent_run()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('success', 'error') AND OLD.status NOT IN ('success', 'error') THEN
    NEW.completed_at = now();
    NEW.duration_ms = EXTRACT(EPOCH FROM (now() - NEW.started_at)) * 1000;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_agent_run_complete
  BEFORE UPDATE ON agent_runs
  FOR EACH ROW
  EXECUTE FUNCTION fn_complete_agent_run();

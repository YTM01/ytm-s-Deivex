# Shadow Ingestion Pipeline

This document describes the passive ingestion foundation for the future strategic intelligence pipeline.

## Scope

The pipeline is intentionally shadow-only.

It must not:
- replace the current `trends` pipeline
- modify newsletter generation or delivery
- change dashboard data sources
- change existing agent contracts
- block an existing route, agent run, or newsletter if shadow persistence fails

It may:
- collect source outputs
- normalize source outputs into `raw_items`
- extract and validate `signals`
- score signals passively
- store traceable metadata for future trends v2

## Flow

```txt
source output
  -> raw_items
  -> signals
  -> future trends v2
```

`future trends v2` is a passive engine only. It must not replace current trends,
modify dashboard routes, modify the current analyzer, or become the newsletter
source until a separate validation phase promotes it explicitly.

Current production flow remains independent:

```txt
web/social agents
  -> analyzer
  -> trends
  -> writer/newsletters
  -> dashboard
```

## Domain Boundaries

`src/server/domains/ingestion`
- Owns raw source item validation, hashing, normalization, and persistence.
- Does not import signal repositories.
- Does not know how future trends are created.

`src/server/domains/signals`
- Owns signal validation, deduplication, scoring, and persistence.
- Depends on `raw_item_id` as an input contract only.
- Does not read or write current `trends`.

`src/server/domains/shadow-ingestion`
- Orchestrates ingestion + signals in shadow mode.
- May call ingestion services and signal services.
- Does not create direct repository coupling between ingestion and signals.

## Tables

### `raw_items`

Stores normalized source outputs from web, social, RSS, or future APIs.

Required traceability fields:
- `agent_run_id`
- `prompt_version`
- `workspace_id` nullable
- `user_id` nullable
- `source_type`
- `provider`
- `content_hash`
- `canonical_hash`

Duplicate protection:

```sql
UNIQUE (canonical_hash)
WHERE status IN ('active', 'duplicate')
```

This allows `rejected` and `error` rows to exist without blocking a later valid insertion.

### `signals`

Stores normalized strategic signals extracted from `raw_items`.

Required traceability fields:
- `raw_item_id`
- `agent_run_id`
- `prompt_version`
- `workspace_id` nullable
- `user_id` nullable
- `dedup_hash`

Duplicate protection:

```sql
UNIQUE (dedup_hash)
WHERE status IN ('active', 'duplicate')
```

This allows failed or rejected signal attempts to be retried later.

## Idempotence

Raw item identity:
- `content_hash`: normalized content hash
- `canonical_hash`: source type + provider + source/external identity + canonical URL + normalized title/content fingerprint

Signal identity:
- `dedup_hash`: signal type + normalized title + normalized text fingerprint + entities + keywords

Repository behavior:
- Query active/duplicate records first.
- Insert only when no active/duplicate record exists.
- Return the existing record when a duplicate is detected.
- Never create duplicate active rows for the same canonical identity.

## Safe Functions

The shadow pipeline exposes safe functions only:

- `safeCaptureRawItem`
- `safeCreateSignal`
- `safeScoreSignal`
- `safeRunShadowIngestion`

These functions must:
- never throw
- return `Result<T, AppError>`
- log failures with structured metadata
- keep shadow failures isolated from production flows

## Events

Events are non-blocking and emitted only through `safeEmitEvent`.

Allowed shadow events:
- `raw_item.captured`
- `raw_item.duplicate_detected`
- `raw_item.rejected`
- `signal.created`
- `signal.duplicate_detected`
- `signal.rejected`
- `signal.scored`

No shadow module may call `emitEvent` directly.

## RLS

RLS is enabled immediately on:
- `raw_items`
- `signals`

No permissive `anon` or `authenticated` policy is created.
Server-side writes use the Supabase service role. User/workspace policies should be added only after workspace ownership and RBAC are finalized.

## Future Integration Step

The current implementation is passive after migration.

The next integration should be reviewed separately:
- optionally call `safeRunShadowIngestion` after web/social source collection
- wrap it as non-blocking shadow work
- never use its result as analyzer input
- never change newsletter or dashboard behavior

See `docs/architecture/trends-engine-v2-guardrails.md` before designing any
future scoring, clustering, or trend snapshot module.

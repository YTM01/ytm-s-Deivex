# Opportunity Radar

Opportunity Radar is a bounded context that transforms existing trends into business decisions.

It does not replace the current trends system. A trend explains what is happening. An opportunity explains what to do next.

## Boundaries

The MVP may read from:

- `trends`

The MVP must not mutate:

- `trends`
- `/api/trends`
- newsletters
- Today Brief
- Content Studio
- analyzer or writer pipelines

All server code lives in:

```txt
src/server/domains/opportunities
```

All files are `server-only`.

## Data Model

`opportunities` stores the current readable shell:

- status
- source type
- title and summary
- business problem
- target users
- market context
- France angle
- risk summary
- next actions
- `latest_version_id`

`opportunity_versions` stores immutable snapshots:

- `opportunity_id`
- `version_number`
- `generation_version`
- `input_hash`
- `snapshot_data`
- `created_at`

`opportunities.latest_version_id` is an explicit foreign key to `opportunity_versions(id)`.

`opportunity_trend_links` links opportunities to source trends without mutating trends.

`opportunity_scores` stores one row per metric:

- `business_potential`
- `timing`
- `market_fit`
- `france_fit`
- `risk`
- `overall`

Each score stores:

- `score_version`
- `score_value`
- `factors`
- `weights`
- `reason_codes`
- `explanation`
- `input_hash`

No opaque score blob is used.

`opportunity_actions` stores user-level actions only:

- `saved`
- `opened`
- `dismissed`
- `archived`

## Deterministic Scoring

Scoring constants live in:

```txt
src/server/domains/opportunities/scoring-versions.ts
```

Current version:

```txt
opportunity-radar-score:v1
```

Scores are computed from structured trend fields:

- score pertinence
- France score
- category
- tags
- source diversity
- recency

No LLM output is allowed as a final score. If future AI enrichment is added, it must be normalized, validated, versioned, and treated as an input factor, never as a final score.

## API

Routes:

- `GET /api/opportunities?status=active`
- `POST /api/opportunities/generate`
- `POST /api/opportunities/[id]/refresh-score`
- `POST /api/opportunities/[id]/actions`

Every route returns JSON for success and failure.

MVP rate limit:

- 5 generations per 10 minutes per user

## Events

Events are emitted only with `safeEmitEvent`:

- `opportunity.created`
- `opportunity.scored`
- `opportunity.action.recorded`
- `opportunity.generation.failed`

Event failures are non-blocking and must never break user flows.

## Future Path

Future versions may add:

- async generation via queue
- LLM-enriched opportunity copy with Zod validation
- links to Strategic Workspace
- Content Studio generation from `opportunity_id`
- reports and alerts

Those integrations must be added through explicit contracts, not by coupling contexts directly.

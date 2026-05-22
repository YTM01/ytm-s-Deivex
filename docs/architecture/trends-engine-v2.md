# Trends Engine V2

Trends Engine V2 is a passive, deterministic, historized trend intelligence foundation.

It runs in parallel with the current production trends system.

## Non-Negotiable Boundaries

V2 must not:
- modify the existing `trends` table
- modify `/api/trends`
- modify dashboard pages
- modify the current analyzer
- modify newsletters or writer
- become the source of truth for newsletters or dashboard trends

The current official product flow remains:

```txt
web/social agents -> analyzer -> trends -> newsletters/dashboard
```

The passive V2 flow is:

```txt
signals -> signal_clusters -> trend_snapshots -> trend_scores -> trend_lifecycle_events
```

## Server Domain

All implementation lives in:

```txt
src/server/domains/trends-v2
```

All files are `server-only`.

No V2 module calls an LLM or external API. Clustering and scoring are deterministic code only.

## Tables

### `signal_clusters`

Groups normalized signals using deterministic fingerprints.

Important fields:
- `workspace_id`
- `user_id`
- `cluster_key`
- `cluster_hash`
- `input_hash`
- `signal_count`
- `first_seen_at`
- `last_seen_at`
- `metadata`

`cluster_hash` is unique only for active/merged rows:

```sql
UNIQUE (cluster_hash)
WHERE status IN ('active', 'merged')
```

### `signal_cluster_memberships`

Historizes signal-to-cluster decisions.

Important fields:
- `signal_cluster_id`
- `signal_id`
- `membership_version`
- `input_hash`
- `membership_score`
- `reason_codes`

### `trend_snapshots`

Immutable passive snapshot of a cluster at a point in time.

Important fields:
- `signal_cluster_id`
- `snapshot_version`
- `input_hash`
- `snapshot_date`
- `signal_count`
- `source_count`
- `first_seen_at`
- `last_seen_at`

Snapshots are not the official `trends` product table.

### `trend_scores`

Immutable score history.

Important fields:
- `trend_snapshot_id`
- `score_name`
- `score_version`
- `input_hash`
- `score_value`
- `factors`
- `weights`
- `reason_codes`
- `explanation`
- `computed_by`
- `computed_at`

### `trend_lifecycle_events`

Passive lifecycle audit trail.

Important fields:
- `trend_snapshot_id`
- `event_type`
- `from_status`
- `to_status`
- `input_hash`
- `reason`
- `metadata`

## Deterministic Scoring

Scoring constants live in:

```txt
src/server/domains/trends-v2/scoring-versions.ts
```

Current version:

```txt
trends-v2-score:v1
```

Supported score names:
- `relevance`
- `confidence`
- `momentum`
- `novelty`
- `sourceQuality`
- `businessSignal`

Every score is computed from structured factors:
- `signalConfidence`
- `signalRelevance`
- `signalNovelty`
- `signalCount`
- `signalVolume`
- `sourceDiversity`
- `sourceCompleteness`
- `recency`
- `clusterStability`

No raw LLM output can be used as a final score. If upstream LLM output exists, it must first be normalized, validated, persisted, hashed, and versioned as an input artifact.

## Auditability

Every clustering, snapshot, score, and lifecycle record stores `input_hash`.

Every score stores:
- score version
- factors
- weights
- reason codes
- explanation payload
- deterministic computed_by value

This makes V2 scores reproducible and explainable.

## Events

Events are emitted only through `safeEmitEvent`.

Allowed V2 events:
- `trend_v2.cluster.created`
- `trend_v2.snapshot.created`
- `trend_v2.scored`

Event persistence failure must never block V2 or the existing product flow.

## Public Product Safety

Until explicit promotion:

```txt
current trends -> dashboard/newsletters
signals -> Trends Engine V2 passive history
```

No V2 service should be imported into current dashboard, analyzer, writer, or newsletter modules.

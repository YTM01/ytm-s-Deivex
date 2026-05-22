# Trends Engine V2 Guardrails

This document defines the non-negotiable constraints for the future Trends Engine V2.

## Operating Mode

Trends Engine V2 must run in parallel with the current trends system.

It must not:
- replace the existing `trends` table as the official product source
- modify existing dashboard trends routes
- modify the current analyzer
- become the primary source for newsletters
- change current newsletter generation behavior

The existing trends system remains the official production source until a separate validation and migration decision is made.

## Passive Responsibilities

Trends Engine V2 may operate only in passive mode for:
- snapshots
- deterministic scoring
- clustering
- confidence calculation
- history tracking
- audit trail generation

It may read from passive foundations such as `raw_items` and `signals`, but it must not write back into the current `trends` production flow without explicit future validation.

## Deterministic Scoring

The scoring engine must be deterministic.

Forbidden:
- using raw, non-normalized LLM output directly as a final score
- generating non-reproducible scores
- mixing prompt text and scoring logic without versioned contracts
- overwriting previous scores without history

Required:
- every score must have a scoring version
- every score must be reproducible from stored inputs
- every score must be explainable through structured factors
- every score must be auditable after the fact
- every score update must be historized

## Score Contract

Each score should store:
- `score_name`
- `score_version`
- `score_value`
- `input_hash`
- `signal_ids` or snapshot references
- `factors` as structured JSON
- `weights` as structured JSON
- `explanation` as deterministic text or structured reason codes
- `computed_at`
- `computed_by`

LLM output may be used only before scoring if it is:
- normalized
- validated with Zod or equivalent schema validation
- persisted as an input artifact
- hashed
- versioned

The final numerical score must be produced by deterministic code.

## History And Auditability

V2 must preserve historical scoring records instead of mutating them silently.

Expected future entities:
- trend snapshots
- signal clusters
- score runs
- score history
- cluster membership history

Every score run should be traceable to:
- source raw items
- normalized signals
- scoring version
- algorithm version
- correlation id
- agent run id when applicable
- prompt version when an upstream LLM normalization step was involved

## Current Product Safety

Until explicit promotion:

```txt
current trends -> dashboard/newsletters
raw_items -> signals -> future trends v2
```

No V2 table or service should become a production dependency for dashboard trends or newsletters.

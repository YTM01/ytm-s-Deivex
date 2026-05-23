# Today Brief

## Role

Today Brief creates a mobile-first daily reading ritual from the current `trends`
system. It does not replace trends, newsletters, analyzer, ingestion, or agents.

## Boundaries

- `GET /api/daily-brief` is read-only.
- `POST /api/daily-brief/generate` calls `generateTodayBriefIfNeeded()`.
- `trend_id` is the source of truth for every item.
- Text fields in `daily_brief_items` are rendering snapshots only.
- Optimistic updates only touch the Today Brief cache.
- Events are emitted only with `safeEmitEvent`.

## Data Flow

```txt
existing trends -> deterministic selector -> daily_briefs -> daily_brief_items
                                      user actions -> daily_brief_item_actions
```

## Tables

- `daily_briefs`: one generated daily digest per user, date, and
  `generation_version`.
- `daily_brief_items`: ordered snapshots linked to source trends.
- `daily_brief_item_actions`: save/archive/open actions with soft-delete
  readiness.

RLS is enabled on all tables. Runtime access is through server routes using the
service role after SSR authentication.

## Generation

`generateTodayBriefIfNeeded()` is deterministic:

- no LLM call
- no external API
- no writes to `trends`
- no mutation of existing dashboard flows
- generation version: `daily-brief:v1`

The selector ranks active trends by:

```txt
score = score_pertinence * 0.65 + france_score * 0.35
```

The generator caps the digest at 5 items and limits category concentration.

## UX

The page lives at `/dashboard/today`.

- mobile-first vertical cards
- fixed skeleton heights to avoid layout shifts
- thumb-friendly 44px actions
- no dense tables
- desktop remains a centered reading surface

## Future Extensions

- scheduled cron generation
- push notification on generated brief
- offline mobile cache
- generated audio brief
- direct handoff to Opportunity Radar

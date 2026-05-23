# Content Studio MVP

Content Studio is a generation-centric bounded context. It transforms an existing source into a versioned content asset without becoming a CMS and without mutating the source domain.

## Scope

Allowed in this MVP:

- Source type: `trend`
- Formats: LinkedIn post, X thread, hooks, summary, video script, CTA
- Generation flow: source -> format -> preview -> generate -> light version history
- Regeneration creates a new immutable version

Explicitly out of scope:

- No mutation of `trends`
- No mutation of newsletters
- No mutation of Today Brief
- No opportunities until the opportunities domain exists
- No async worker implementation yet
- No optimistic generation in the UI

## Data Model

`content_assets` stores the stable asset shell:

- source reference
- format
- status
- title
- `latest_version_id`

`content_asset_versions` stores immutable generations:

- status: `pending`, `generated`, `failed`
- `generation_version`
- `prompt_version`
- `input_hash`
- typed JSON output
- raw provider output
- `generation_metadata`

`content_assets.latest_version_id` is an explicit foreign key to `content_asset_versions(id)`.

## Generation Metadata

`generation_metadata` is reserved for observability and future queues:

- token usage
- latency
- stop reason
- provider response id
- generation params

## Rate Limit

MVP rate limit:

- 5 generations per 10 minutes per user
- generate and regenerate share the same bucket

This is currently an in-memory Next.js process limiter. It is acceptable for local/MVP usage and should move to Redis or Supabase-backed counters before multi-instance production.

## Events

Events are emitted only through `safeEmitEvent`:

- `content.generated`
- `content.regenerated`
- `content.generation.failed`

Event failures are non-blocking and must never break generation, API responses, or source domains.

## Validation

Validation happens before database writes:

- request payloads use Zod
- AI output is parsed and validated with a discriminated union before persistence
- failed/invalid provider responses are returned as JSON API errors

## Future Queue Path

The `pending` and `failed` version statuses prepare an async path:

1. API creates a pending version.
2. Queue worker performs generation.
3. Worker validates output.
4. Worker updates version to generated or failed.
5. UI subscribes via polling/realtime.

The MVP remains synchronous to avoid introducing a real worker before the platform queue is validated.

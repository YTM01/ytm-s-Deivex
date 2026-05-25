# Reports & Exports

## Role

Reports & Exports is an Activation bounded context. It turns selected strategic
inputs into versioned, exportable reports without owning or mutating the source
domains.

It reads from:

- trends
- opportunities
- projects
- project deliverables
- project comments and assignments
- competitive research reports

It owns:

- `reports`
- `report_versions`
- `report_exports`

## MVP Scope

The MVP is generation-centric, not CMS-centric:

```txt
source selection -> template generation -> preview -> export
```

Supported report types:

- executive
- investor
- client
- market
- project
- competitive

Supported export types:

- Markdown
- Notion-ready Markdown
- PDF

## Adjustments Applied

### No `report_sections` Table

The MVP stores section structure in:

```txt
reports.sections_metadata jsonb
```

This avoids an early table model before the report editor and regeneration
flows are fully validated.

### PDF Reuse

The MVP does not introduce a new PDF renderer.

PDF export delegates internally to the existing route:

```txt
/api/download/pdf
```

This keeps PDF behavior stable and avoids duplicating rendering logic.

## Data Flow

```txt
POST /api/reports/generate
  -> validate input with Zod
  -> fetch source data read-only
  -> render deterministic Markdown template
  -> create reports row
  -> create report_versions row
  -> update reports.latest_version_id
  -> emit report.generated via safeEmitEvent
```

Exports:

```txt
POST /api/reports/:id/export
  -> create report_exports pending row
  -> markdown/notion: stream Markdown response
  -> pdf: call /api/download/pdf internally
  -> mark export exported/failed
  -> emit report.exported or report.export.failed
```

## Non-Regression Rules

- Trends are read-only.
- Opportunities are read-only.
- Strategy Workspace is read-only except report links may be added later.
- Newsletters, Today Brief, Content Studio and Watchlists are untouched.
- Existing `/api/download/pdf` and `/api/download/markdown` remain compatible.
- All report server modules are `server-only`.
- All report writes are validated before DB write.
- Events use only `safeEmitEvent`.

## Future Evolution

- Regeneration support with multiple versions.
- Real Notion OAuth/API connector.
- Branded PDF templates.
- Report sharing links.
- Team/workspace permissions.
- Report sections table if the product evolves into an editor.

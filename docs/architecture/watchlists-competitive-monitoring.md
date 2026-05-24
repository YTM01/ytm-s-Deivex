# Watchlists & Competitive Monitoring

Watchlists & Competitive Monitoring est un bounded context passif pour surveiller des marches, keywords, sources et concurrents sans remplacer les pipelines existants.

## Scope

Inclus:

- watchlists utilisateur;
- keywords et sources associes;
- concurrents et sources concurrentes;
- jobs/runs de monitoring passifs;
- snapshots concurrents versionnes;
- detection deterministe de changements;
- rapports de competitive research versionnes;
- APIs backend JSON.

Exclus:

- dashboard complet Watchlists;
- scraping automatique global;
- workers reels;
- queue runtime;
- integration active avec Smart Alerts;
- modification des trends existantes;
- modification newsletters, analyzer, writer, Today Brief, Content Studio ou Opportunities.

## Boundaries

Tous les modules serveur vivent dans:

```txt
src/server/domains/watchlists
```

Tous les fichiers sont `server-only`.

Le domaine peut lire ses propres tables et, plus tard, exposer des evenements pour d'autres domaines. Il ne doit pas importer Smart Alerts, Trends V2, Opportunities, newsletters ou agents existants pour produire des effets de bord.

## Data Flow

```txt
watchlists + competitors + sources
        |
        v
manual pipeline routes
        |
        v
monitoring_jobs + monitoring_runs
        |
        v
competitor_snapshots
        |
        v
competitor_changes
        |
        v
competitive_research_reports + versions
```

## Tables

`watchlists`

- shell utilisateur;
- status `active`, `paused`, `archived`;
- prepare multi-tenant via `workspace_id`.

`watchlist_keywords`, `watchlist_sources`, `watchlist_competitors`

- configurent le perimetre de surveillance;
- restent decouples des sources historiques du produit.

`competitors`, `competitor_sources`

- representent les concurrents et les URLs surveillables;
- aucun scraping automatique n'est declenche par creation.

`monitoring_jobs`

- objet future-proof pour queues/workers;
- contient `timeout_seconds`, `job_lock_key`, `input_hash`, metadata et summary;
- reste passif en MVP.

`monitoring_runs`

- journalise les executions manuelles;
- contient `idempotency_key`, `input_hash`, `started_at`, `completed_at`, `duration_ms`, `result_summary` et `error_message`.

`competitor_snapshots`

- snapshot immuable d'une source concurrente;
- contient `snapshot_version`, `capture_version`, `input_hash`, `content_hash`, `normalized_hash`.

`competitor_changes`

- changement detecte deterministiquement entre deux snapshots;
- contient `change_version`, `input_hash`, `change_hash`, `severity`, `reason_codes`.

`competitive_research_reports`

- shell courant du rapport;
- contient `latest_version_id`.

`competitive_research_report_versions`

- historise le rendu et les inputs;
- contient `generation_version`, `prompt_version`, `input_hash`, `report_snapshot`, `rendered_markdown`, `generation_metadata`.

## APIs

CRUD backend:

- `GET /api/watchlists`
- `POST /api/watchlists`
- `PATCH /api/watchlists/[id]`
- `DELETE /api/watchlists/[id]`
- `GET /api/competitors`
- `POST /api/competitors`
- `PATCH /api/competitors/[id]`
- `DELETE /api/competitors/[id]`

Pipeline manuel:

- `POST /api/watchlists/[id]/monitor`
- `POST /api/competitors/[id]/snapshot`
- `POST /api/competitors/[id]/detect-changes`

Historique:

- `GET /api/competitor-changes`
- `GET /api/monitoring-runs`
- `GET /api/competitive-research`
- `GET /api/competitive-research/[id]`
- `POST /api/competitive-research/generate`

Toutes les routes retournent du JSON pour succes et erreur.

## Events

Events emis uniquement via `safeEmitEvent`:

- `watchlist.created`
- `watchlist.updated`
- `watchlist.monitored`
- `competitor.created`
- `competitor.updated`
- `competitor.snapshot.created`
- `competitor.change.detected`
- `competitive_research.generated`
- `competitive_research.generation.failed`

Un echec d'event ne doit jamais casser la creation de watchlist, snapshot, change ou rapport.

## Future Integration Path

Future path documente, non implemente:

```txt
competitor_changes
        |
        v
Smart Alerts evaluator as read-only source
        |
        v
notifications / deliveries
```

Cette integration devra etre ajoutee par contrat explicite dans Smart Alerts. Watchlists ne doit pas creer directement des notifications.

## Production Guardrails

- RLS activee sur toutes les tables;
- pas de policy permissive ajoutee dans le MVP;
- Zod avant chaque DB write;
- fonctions `safe*` non throw;
- `Result<T, AppError>` pour la couche service;
- aucun GET mutatif;
- aucune execution automatique;
- aucun appel LLM ou provider externe dans le MVP;
- hashing stable pour idempotence et audit.

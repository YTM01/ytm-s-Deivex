# Usage Metering & Billing Foundation

## Objectif

Cette fondation ajoute une couche plateforme passive pour :

- mesurer l'usage ;
- préparer les quotas durables ;
- rendre les données billing-ready ;
- alimenter un dashboard usage ;
- soutenir l'observabilité produit.

Elle ne remplace aucune logique métier existante et ne modifie pas les flux
Trends, Newsletters, Today Brief, Opportunities, Content Studio, Reports ou
Smart Alerts.

## Bounded Context

```txt
src/server/domains/usage-billing
```

Ce domaine est transversal. Il ne doit pas importer les domaines métier.

Règles :

- `src/server/domains/usage-billing/*` est server-only ;
- les composants React n'importent jamais `src/server/*` ;
- les écritures passent par des services `safe*` ;
- les erreurs de metering ne doivent pas bloquer les flux métier ;
- les événements sont émis uniquement via `safeEmitEvent`.

## Tables

### `usage_metering_events`

Journal append-only billing-ready.

Champs clés :

- `feature_key`
- `meter_key`
- `quantity`
- `unit`
- `event_origin`
- `metering_version`
- `quota_policy_version`
- `idempotency_key`
- `correlation_id`
- `metadata`

`event_origin` indique le domaine source, par exemple :

```txt
content-studio
reports
alerts
opportunities
```

`metering_version` permet d'auditer les changements futurs de logique de
comptage.

### `usage_quota_policies`

Définit les limites par plan, feature, meter et période.

Exemples de périodes :

- `rolling_10m`
- `daily`
- `monthly`
- `lifetime`

### `usage_quota_overrides`

Permet d'ajouter une exception user/workspace sans modifier la policy globale.

### `usage_rollups_daily`

Agrégats journaliers destinés aux dashboards et au reporting.

### `billing_ledger_entries`

Ledger futur pour facturation. Aucun provider de paiement n'est branché dans ce
MVP.

### `analytics_events`

Événements produit optimisés pour lecture dashboard. Ils restent distincts du
ledger billing.

## Event Flow

```txt
business domain
  -> safeRecordUsage()
  -> usage_metering_events
  -> safeEmitEvent("usage.metered")
  -> future rollups / billing / dashboards
```

Événements ajoutés :

```txt
usage.metered
usage.quota.checked
usage.quota.exceeded
usage.rollup.created
billing.ledger.recorded
analytics.event.recorded
```

## Quotas

La stratégie MVP est durable mais passive :

- les policies et overrides sont stockés en base ;
- `safeCheckQuota()` retourne une décision typée ;
- aucun ancien flux n'est bloqué tant que l'intégration n'est pas validée ;
- les rate limits en mémoire existants pourront migrer vers cette fondation.

## APIs

Routes créées :

```txt
GET  /api/usage/summary
GET  /api/usage/events
POST /api/usage/events
GET  /api/usage/quotas
POST /api/usage/quotas
GET  /api/admin/usage
GET  /api/admin/billing-ledger
```

Toutes les routes :

- retournent du JSON ;
- utilisent l'auth serveur ;
- sont `runtime = "nodejs"` ;
- sont `dynamic = "force-dynamic"`.

## Dashboard

```txt
/dashboard/usage
```

La page expose :

- usage total ;
- origines instrumentées ;
- quotas suivis ;
- événements récents.

Elle consomme uniquement `/api/usage/summary`.

## Future Integration

Étapes futures recommandées :

1. Brancher Content Studio sur `safeCheckQuota()` puis `safeRecordUsage()`.
2. Brancher Opportunity Radar.
3. Brancher Reports & Exports.
4. Créer un job rollup durable.
5. Ajouter Stripe ou un provider billing.
6. Ajouter des exports admin.

Chaque branchement doit rester incrémental et anti-régression.


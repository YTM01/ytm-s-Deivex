# Master Creation Blueprint - OS de veille stratégique IA

## Objectif du document

Ce document définit l'architecture produit, UX, data, agents IA et scalabilité technique avant toute implémentation.

L'objectif n'est pas d'ajouter des fonctionnalités isolées, mais de structurer la plateforme comme un véritable OS de veille stratégique capable de :

- détecter des signaux ;
- les transformer en tendances ;
- convertir les tendances en opportunités ;
- générer des actions concrètes ;
- créer des contenus, rapports, alertes et décisions business ;
- soutenir une évolution SaaS premium, collaborative et mobile-first.

## Vision produit

La plateforme actuelle est déjà une base solide : Next.js App Router, Supabase, React Query, dashboard, sources configurables, pipeline multi-agents, newsletters, emails, espace stratégique, agents projet et observabilité.

La prochaine étape consiste à passer de :

```txt
Trouver des tendances
```

à :

```txt
Détecter, prioriser, expliquer et transformer les signaux en opportunités exploitables.
```

Le positionnement cible :

```txt
Un OS de veille stratégique pour entrepreneurs, startups, créateurs, agences, consultants et marketeurs.
```

## 1. Product System Architecture

### Domaines métiers principaux

| Domaine | Rôle | Entités clés actuelles/futures |
|---|---|---|
| Ingestion | Collecter les signaux depuis sources web/social/RSS | `sources`, futurs `raw_items`, `scrape_jobs` |
| Signal Intelligence | Transformer données brutes en signaux propres | `agent_runs`, futurs `signals`, `signal_clusters` |
| Trend Intelligence | Détecter, scorer, historiser les tendances | `trends`, futurs `trend_snapshots`, `trend_scores` |
| Opportunity OS | Transformer trends en opportunités business | futurs `opportunities`, `opportunity_scores` |
| Activation | Transformer insights en newsletters, contenus, rapports | `newsletters`, `project_deliverables`, futurs `content_assets`, `reports` |
| Delivery | Envoyer email, alertes, Slack, mobile push | `newsletter_recipients`, `newsletter_email_logs`, futurs `alert_rules`, `notifications` |
| Strategy Workspace | Projets, agents stratégiques, livrables | `projects`, `agent_conversations`, `project_deliverables` |
| Admin & Observability | Monitoring, logs, erreurs, usage, billing | `agent_runs`, logs email, futurs `events`, `usage_metering` |

### Flux produit cible

```txt
Sources
  -> Raw Items
  -> Signals
  -> Trends
  -> Opportunities
  -> Actions
       -> Alerts
       -> Newsletters
       -> Content Assets
       -> Reports
       -> Strategic Projects
```

### Principe architectural clé

La table `trends` ne doit plus être l'objet métier central unique.

La plateforme doit progressivement introduire :

- `signals` pour les signaux bruts ou semi-qualifiés ;
- `opportunities` pour les opportunités business actionnables ;
- `content_assets` pour les contenus générés ;
- `alert_rules` et `notifications` pour la rétention ;
- `events` pour analytics, billing et observabilité.

## 2. Bounded Contexts

Les frontières produit doivent rester nettes.

| Bounded context | Responsabilité | Ne doit pas dépendre directement de |
|---|---|---|
| Ingestion | Sources, scraping, récupération données | UI dashboard, newsletters |
| Agents Pipeline | Orchestration IA, exécution, logs | composants React |
| Trends | Stockage, scoring, catégorisation | envoi email |
| Opportunities | Transformation business des tendances | scraping brut |
| Delivery | Newsletters, alertes, emails, notifications | logique stratégique projet |
| Strategy Workspace | Projets, agents stratégiques, livrables | scraping et ingestion |
| Analytics | Événements, usage, performance produit | UI spécifique d'une page |
| Admin | Supervision, contrôle, modération | logique client finale |

Chaque contexte doit exposer des contrats clairs :

- services backend ;
- API routes ou server actions ;
- types partagés ;
- événements métier ;
- logs observables.

## 3. Feature Architecture

### Vue globale des futurs services

| Service | Objectif métier | Données nécessaires | Agents IA | Backend | Frontend | Risques |
|---|---|---|---|---|---|---|
| Radar Opportunités | Convertir trends en actions business | trends, scores, tags, sources | `opportunity_mapper` | `opportunities`, scoring | page Opportunités + cards | overlap avec trends |
| Alertes intelligentes | Retenir via notifications pertinentes | trends, catégories, scores | `alert_router` optionnel | `alert_rules`, cron, logs | rules builder simple | bruit excessif |
| Brief quotidien | Créer un rituel d'usage | top trends, opportunities | `brief_writer` | cron + digest | Today Brief mobile-first | redondance newsletter |
| Content Studio | Transformer insight en contenu | trend/opportunity + persona + format | `content_generator` | `content_assets` | drawer/actions depuis trend | qualité variable |
| Watchlists | Suivre marché/concurrent/keyword | keywords, sources, competitors | `watchlist_researcher` | `watchlists`, jobs | saved views | complexité scraping |
| Idea Validation Sprint | Transformer une trend en test business | trend/opportunity/project | agents stratégiques actuels | lien opportunity -> project | flow guidé | scope trop large |
| Forecasting | Prédire momentum 30/90 jours | historique snapshots | `forecast_agent` | `trend_snapshots` | courbes momentum | besoin historique fiable |
| Competitive Intelligence | Suivre changements concurrents | competitor sources, snapshots | `competitor_monitor` | diffs, snapshots | vue changements | scraping fragile |
| Workspace équipe | Collaboration et rétention B2B | comments, assignments, teams | aucun obligatoire | teams/RBAC | commentaires/tags | multi-tenant/RBAC |
| Reports premium | Livrables clients/investisseurs | trends, opportunities, workspace | `report_writer` | `reports`, exports | PDF/Notion export | rendu/export robuste |

### Service 1 - Radar Opportunités

Objectif métier : transformer une tendance en opportunité exploitable.

Utilisateurs cibles :

- entrepreneurs ;
- consultants ;
- agences ;
- startups ;
- créateurs.

Données nécessaires :

- trend source ;
- score pertinence ;
- score France ;
- catégorie ;
- tags ;
- sources ;
- historique si disponible ;
- profil utilisateur ou workspace.

Agents IA impliqués :

- `opportunity_mapper` ;
- `score_calibrator` ;
- éventuellement `brief_writer`.

Logique backend :

- créer `opportunities` depuis les tendances prioritaires ;
- éviter les doublons ;
- versionner le score ;
- stocker la justification ;
- lier chaque opportunité à une ou plusieurs trends.

Logique frontend :

- page `/dashboard/opportunities` ;
- cards avec score, timing, marché, risque, next step ;
- filtres par potentiel business, catégorie, urgence, France Fit ;
- action "Créer un projet stratégique".

Difficulté : moyenne.

Risque architecture : créer un doublon mal défini de `trends`. La différence doit être claire :

- une trend décrit ce qui se passe ;
- une opportunity décrit quoi faire avec.

### Service 2 - Alertes intelligentes

Objectif métier : faire revenir l'utilisateur sans qu'il doive ouvrir le dashboard.

Données nécessaires :

- catégories ;
- scores ;
- mots-clés ;
- watchlists ;
- préférences utilisateurs ;
- canaux de notification.

Agents IA impliqués :

- `alert_router` optionnel pour décider si un signal mérite notification ;
- `brief_writer` pour alertes résumées.

Backend :

- `alert_rules` ;
- `alert_deliveries` ;
- cron régulier ;
- déduplication ;
- rate limiting ;
- logs d'échec.

Frontend :

- builder simple : "Alerte si score > 75 dans Marketing Growth" ;
- préférences email, Slack, Discord, push plus tard ;
- historique des alertes envoyées.

Difficulté : moyenne.

Risque : trop d'alertes tue la valeur. Prévoir seuils, digest et silence mode.

### Service 3 - Brief quotidien

Objectif métier : créer un rituel quotidien.

Données nécessaires :

- trends récentes ;
- opportunities prioritaires ;
- catégories préférées ;
- saved views ;
- historique utilisateur.

Agents IA :

- `brief_writer`.

Backend :

- cron quotidien ;
- table `daily_briefs` ;
- génération personnalisée ;
- email ou notification.

Frontend :

- page "Today Brief" ;
- 5 cartes actionnables ;
- lecture mobile-first ;
- actions rapides : save, archive, content, project.

Difficulté : faible à moyenne.

Risque : produire un résumé trop générique. Le brief doit être orienté décision.

### Service 4 - Content Studio

Objectif métier : transformer une trend en actif de contenu immédiatement publiable.

Formats MVP :

- post LinkedIn ;
- thread X ;
- script vidéo court ;
- snippet newsletter ;
- angle viral.

Données nécessaires :

- trend ;
- opportunity optionnelle ;
- persona ;
- ton ;
- canal ;
- longueur.

Agents :

- `content_generator` ;
- `viral_angle_finder`.

Backend :

- table `content_assets` ;
- prompt versioning ;
- statut draft/published/exported ;
- lien vers trend/opportunity.

Frontend :

- bouton "Transformer en post" sur chaque trend ;
- drawer de génération ;
- sélecteur de format ;
- résultat éditable ;
- historique des assets.

Difficulté : moyenne.

Risque : UX trop proche d'un simple générateur IA. La valeur vient du contexte trend + scoring + angle business.

### Service 5 - Watchlists

Objectif métier : permettre à l'utilisateur de surveiller un marché, une catégorie, un concurrent ou un keyword.

Données :

- keywords ;
- sources ;
- catégories ;
- concurrents ;
- régions ;
- seuils.

Agents :

- `watchlist_researcher` ;
- `competitor_monitor` si concurrentiel.

Backend :

- `watchlists` ;
- `watchlist_sources` ;
- jobs programmés ;
- résultats reliés à signals/trends/opportunities.

Frontend :

- page Watchlists ;
- cards par watchlist ;
- saved views ;
- activité récente ;
- alertes associées.

Difficulté : moyenne à élevée.

Risque : multiplier les sources sans contrôle qualité.

### Service 6 - Idea Validation Sprint

Objectif métier : passer d'une opportunité à un test business concret.

Données :

- trend ;
- opportunity ;
- projet stratégique ;
- cible ;
- hypothèses ;
- canaux ;
- KPI.

Agents :

- agents stratégiques actuels ;
- `validation_sprint_agent`.

Backend :

- lien `opportunity_id` vers `projects` ;
- templates de sprint ;
- livrables générés.

Frontend :

- CTA "Valider cette idée" ;
- flow guidé ;
- checklist validation ;
- livrables : landing, audience, offre, canaux, KPI.

Difficulté : moyenne.

Risque : devenir trop large. Garder un sprint court et actionnable.

### Service 7 - Forecasting

Objectif métier : anticiper la trajectoire d'une tendance.

Données :

- snapshots quotidiens ;
- mentions ;
- score historique ;
- sources ;
- engagement social.

Agents :

- `forecast_agent`.

Backend :

- `trend_snapshots` ;
- `trend_momentum` ;
- jobs quotidiens ;
- versioning de score.

Frontend :

- courbe 30/90 jours ;
- badges : accélère, stable, décline ;
- explication du momentum.

Difficulté : élevée.

Risque : prédiction fragile sans historique suffisant.

### Service 8 - Competitive Intelligence

Objectif métier : détecter les changements concurrents.

Données :

- sites concurrents ;
- pages pricing ;
- landing pages ;
- changelogs ;
- offres d'emploi ;
- social mentions.

Agents :

- `competitor_monitor` ;
- `competitor_diff_analyzer`.

Backend :

- `competitors` ;
- `competitor_snapshots` ;
- `competitor_changes` ;
- diff HTML/text ;
- alertes.

Frontend :

- vue "Changements détectés" ;
- avant/après ;
- impact estimé ;
- action recommandée.

Difficulté : élevée.

Risque : scraping fragile, faux positifs.

### Service 9 - Workspace équipe

Objectif métier : augmenter la valeur B2B, la rétention et l'ARPA.

Données :

- teams ;
- membres ;
- rôles ;
- commentaires ;
- assignations ;
- collections ;
- saved views.

Agents :

- pas nécessaire au MVP ;
- plus tard : agent de synthèse d'équipe.

Backend :

- `teams` ;
- `team_members` ;
- `comments` ;
- `assignments` ;
- RBAC ;
- RLS stricte.

Frontend :

- commentaires sur trend/opportunity ;
- assignation ;
- collections partagées ;
- vues sauvegardées.

Difficulté : élevée.

Risque : dette multi-tenant si ajouté trop tard sans modèle clair.

### Service 10 - Reports premium

Objectif métier : créer des livrables prêts pour clients, investisseurs ou direction.

Données :

- trends ;
- opportunities ;
- notes ;
- workspace ;
- scoring ;
- sources.

Agents :

- `report_writer` ;
- `executive_summary_agent`.

Backend :

- `reports` ;
- `report_sections` ;
- export PDF/Markdown/Notion ;
- historique.

Frontend :

- générateur de rapport ;
- templates ;
- preview ;
- export.

Difficulté : moyenne.

Risque : qualité du rendu PDF/export.

## 4. Information Architecture

### Navigation cible desktop

```txt
Dashboard
Today Brief
Trends
Opportunities
Watchlists
Newsletters
Content Studio
Strategy Workspace
Reports
Agents & Runs
Sources
Admin
Settings
```

### Rôle de chaque section

| Section | Rôle UX |
|---|---|
| Dashboard | Vue d'ensemble, santé globale, signaux récents |
| Today Brief | Rituel quotidien, lecture rapide |
| Trends | Base de connaissance filtrable |
| Opportunities | Décisions business, priorisation |
| Watchlists | Surveillance personnalisée |
| Newsletters | Historique et envois |
| Content Studio | Génération d'actifs de contenu |
| Strategy Workspace | Projets, agents, livrables |
| Reports | Rapports premium exportables |
| Agents & Runs | Observabilité technique |
| Sources | Configuration ingestion |
| Admin | Supervision |
| Settings | Préférences, billing, intégrations |

### Hiérarchie UX

1. Vue rapide : Today Brief, Dashboard.
2. Exploration : Trends, Watchlists.
3. Décision : Opportunities.
4. Activation : Content Studio, Newsletters, Reports.
5. Stratégie long terme : Strategy Workspace.
6. Configuration : Sources, Admin, Settings.

### Mobile-first

Le mobile ne doit pas être une version compressée du dashboard desktop.

Expérience mobile cible :

- écran principal : Today Brief ;
- cartes verticales ;
- actions rapides : save, archive, transformer, alerter ;
- push notifications ;
- lecture offline plus tard ;
- pas de grands tableaux ;
- navigation bottom ou raccourcis contextuels.

## 5. AI Agents Ecosystem

### Agents actuels

| Agent | Rôle actuel |
|---|---|
| `web_researcher` | collecte web |
| `social_researcher` | collecte social |
| `analyzer` | transforme résultats en trends |
| `writer` | génère newsletter |
| `orchestrator` | pilote le pipeline |
| agents stratégiques | accompagnement projet |

### Agents futurs

| Agent | Responsabilité | Input | Output |
|---|---|---|---|
| `signal_normalizer` | nettoyer, dédupliquer, qualifier | raw items | signals propres |
| `trend_analyzer` | créer et scorer trends | signals | trends |
| `opportunity_mapper` | convertir trends en opportunités | trends | opportunities |
| `score_calibrator` | harmoniser les scores | trends/opportunities | scores versionnés |
| `brief_writer` | générer brief quotidien | top trends/opportunities | daily brief |
| `content_generator` | créer posts/scripts/threads | trend/opportunity + format | content assets |
| `viral_angle_finder` | proposer angles de contenu | trend + audience | hooks/angles |
| `alert_router` | décider quelles alertes envoyer | alert rules + trends | notifications |
| `forecast_agent` | prédire momentum | snapshots | forecast |
| `competitor_monitor` | détecter changements concurrents | competitor sources | changes/diffs |
| `report_writer` | produire rapports premium | workspace data | report |

### Règles d'or agents IA

- Un agent = une responsabilité claire.
- Aucun agent ne doit faire scraping + analyse + writing dans le même bloc.
- Tous les outputs critiques doivent être validés par Zod.
- Chaque run doit avoir `agent_run_id`, `input_hash`, `model`, `prompt_version`, `status`, `duration_ms`.
- Les prompts doivent être versionnés.
- Les résultats doivent être rejouables ou auditables.

## 6. Data & Database Blueprint

### Tables futures recommandées

```txt
raw_items
signals
signal_clusters
trends
trend_snapshots
trend_scores
opportunities
opportunity_scores
watchlists
watchlist_sources
alert_rules
alert_deliveries
notifications
daily_briefs
content_assets
reports
report_sections
teams
team_members
comments
assignments
saved_views
events
usage_metering
```

### Relations métier clés

```txt
sources -> raw_items
raw_items -> signals
signals -> trends
trends -> opportunities
trends -> content_assets
opportunities -> projects
opportunities -> reports
watchlists -> signals/trends
alert_rules -> notifications
teams -> users/projects/comments
events -> analytics/billing
```

### Event system

Événements à standardiser :

```txt
source.scraped
signal.created
signal.clustered
trend.created
trend.scored
trend.saved
trend.archived
opportunity.created
opportunity.scored
alert.triggered
notification.sent
newsletter.created
newsletter.sent
content.generated
project.created
report.exported
agent.run.started
agent.run.failed
agent.run.completed
```

### Champs transverses à prévoir

Pour les futures tables métier :

- `id`;
- `workspace_id` ou `tenant_id`;
- `user_id` ou `created_by`;
- `status`;
- `metadata jsonb`;
- `created_at`;
- `updated_at`;
- `version`;
- `source_ids`;
- `prompt_version` si généré par IA;
- `confidence_score` si pertinent.

## 7. UX Strategy

### UX desktop

Objectif : permettre l'analyse, la comparaison et l'action.

Principes :

- navigation gauche stable ;
- vues denses mais propres ;
- filtres en dropdown, pas tabs horizontales excessives ;
- saved views pour éviter de répéter les mêmes filtres ;
- drawers pour actions rapides ;
- pages dédiées pour décisions importantes ;
- états vides actionnables ;
- logs visibles pour confiance.

### UX mobile

Objectif : consulter vite, décider vite, sauvegarder vite.

Principes :

- Today Brief en premier ;
- cartes verticales ;
- actions en bas ou proches du pouce ;
- push notifications ;
- lecture offline plus tard ;
- éviter les tables ;
- micro-interactions sobres.

### UX décision

Chaque trend doit répondre à :

- Que se passe-t-il ?
- Pourquoi c'est important ?
- Pour qui c'est utile ?
- Quel est le timing ?
- Quelle action faire maintenant ?

Chaque opportunity doit répondre à :

- Quel problème business ?
- Quelle cible ?
- Quel potentiel ?
- Quel risque ?
- Quelle prochaine étape ?

### UX alertes

Les alertes doivent être rares, utiles et contrôlables.

Règles :

- seuils explicites ;
- digest possible ;
- snooze ;
- historique ;
- explication "pourquoi vous recevez cette alerte".

### UX collaboration

Pour les équipes :

- commenter ;
- assigner ;
- sauvegarder ;
- partager une vue ;
- transformer une trend en tâche ou rapport.

## 8. Product Prioritization

### Roadmap MVP

Objectif : augmenter rapidement la valeur perçue sans dette lourde.

Priorités :

1. Sauvegarder / archiver / à suivre une trend.
2. Brief quotidien personnalisé.
3. Content Studio simple depuis une trend.
4. Alertes email simples par catégorie/score.
5. Envoyer une trend vers un projet stratégique.

### Roadmap V2

Objectif : créer le coeur premium.

Priorités :

1. Radar Opportunités.
2. Watchlists.
3. Idea Validation Sprint.
4. Rapports PDF/Markdown.
5. Exports Notion/Airtable.

### Roadmap Premium

Objectif : augmenter ARPA et différenciation.

Priorités :

1. Scoring avancé : Business Potential, Timing, France Fit, Content Potential.
2. Workspace équipe.
3. Slack/Discord notifications.
4. Content Studio multiformat.
5. Reports clients/investisseurs.

### Roadmap Enterprise

Objectif : moat et gros comptes.

Priorités :

1. Forecasting 30/90 jours.
2. Competitive monitoring.
3. RBAC avancé.
4. API publique.
5. Audit logs.
6. SLA et monitoring enterprise.

## 9. Technical Scalability

### Architecture cible

```txt
Next.js App Router
  -> Server Components for read-heavy pages
  -> Client Components for interactive controls
  -> API Routes / Server Actions for mutations

Supabase Postgres
  -> RLS
  -> migrations
  -> auth
  -> realtime later

Worker Layer
  -> cron jobs
  -> queues
  -> retries
  -> idempotent jobs

AI Orchestration
  -> agent runs
  -> prompt versions
  -> JSON validation
  -> observability

Event System
  -> analytics
  -> notifications
  -> billing
  -> audit
```

### Points de scalabilité à prévoir

- workers pour les agents longs ;
- queue pour éviter les timeouts ;
- jobs idempotents avec `job_id` et `input_hash` ;
- retry/backoff ;
- rate limiting par user/workspace ;
- multi-tenant avec `workspace_id` ;
- RLS stricte ;
- event-driven architecture ;
- API versionnée `/api/v1` ;
- webhooks pour Slack, Notion, Airtable ;
- realtime pour notifications/collaboration ;
- mobile app future avec endpoints stables.

### Performance frontend

Principes à garder :

- pousser les client components le plus bas possible ;
- éviter les waterfalls API ;
- charger en parallèle les données indépendantes ;
- utiliser des skeletons utiles ;
- virtualiser les longues listes ;
- éviter les imports lourds inutiles ;
- optimiser les interactions critiques ;
- limiter les dashboards trop chargés sur mobile.

## 10. Monetization Strategy

### Plans SaaS

| Plan | Fonctionnalités |
|---|---|
| Free | dashboard limité, trends récentes, newsletters basiques |
| Pro | alertes, brief quotidien, content studio, saved views |
| Business | watchlists, radar opportunités, rapports, exports, multi-emails |
| Enterprise | forecasting, competitive monitoring, workspace équipe, RBAC, API, SLA |

### Fonctionnalités de rétention

- brief quotidien ;
- alertes intelligentes ;
- watchlists ;
- saved views ;
- historique d'opportunités ;
- notifications.

### Fonctionnalités d'upsell

- Radar Opportunités ;
- Content Studio ;
- rapports premium ;
- exports ;
- workspace équipe ;
- competitive intelligence ;
- forecasting.

### Fonctionnalités virales

- posts LinkedIn générés ;
- cartes visuelles "Trend of the day" ;
- rapports PDF brandés ;
- newsletter partageable ;
- score public "Opportunity Score".

### Moat stratégique

Le moat ne vient pas seulement des agents IA.

Il vient de :

- scoring propriétaire ;
- historique de signaux ;
- données comportementales ;
- watchlists personnalisées ;
- workflows actionnables ;
- intégrations ;
- assets générés et réutilisables ;
- workspace collaboratif.

## Recommandation finale

Le trio prioritaire à construire est :

```txt
Brief Quotidien + Content Studio + Radar Opportunités
```

Pourquoi :

- le Brief Quotidien crée la rétention ;
- le Content Studio donne une valeur immédiate ;
- le Radar Opportunités transforme la plateforme en outil décisionnel premium.

Ensuite seulement :

- Watchlists ;
- Idea Validation Sprint ;
- Reports ;
- Collaboration ;
- Forecasting ;
- Competitive Intelligence.

Le principe directeur :

```txt
Chaque nouvelle fonctionnalité doit faire passer l'utilisateur de :
"j'ai vu une tendance"
à :
"je sais quoi faire maintenant".
```


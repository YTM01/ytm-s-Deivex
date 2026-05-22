# Event Foundation

## Objectif

La fondation événementielle est une couche passive destinée à préparer :

- analytics ;
- billing futur ;
- auditabilité ;
- observabilité ;
- orchestration agents ;
- queue system futur.

Elle ne doit pas modifier le comportement métier existant.

## Table `events`

La table `events` est un journal append-only logique.

Colonnes :

| Colonne | Rôle |
|---|---|
| `id` | identifiant unique de l'événement |
| `name` | nom stable au format `domain.entity.action` |
| `version` | version du contrat d'événement |
| `occurred_at` | moment où l'événement métier s'est produit |
| `workspace_id` | futur périmètre multi-tenant |
| `user_id` | utilisateur lié à l'événement si disponible |
| `actor_type` | `system`, `user`, `admin`, `agent` ou `service` |
| `actor_id` | identifiant de l'acteur si disponible |
| `correlation_id` | trace commune API, agent run, job, event |
| `causation_id` | parent optionnel de l'événement |
| `source` | module émetteur |
| `payload` | données métier validées |
| `metadata` | métadonnées opérationnelles sanitisées |
| `created_at` | date d'insertion |

## RLS

RLS est activée dès la création de la table.

Aucune policy permissive n'est créée pour `anon` ou `authenticated`.

Les écritures serveur passent par la service role Supabase. Les futures policies admin/RBAC devront être ajoutées seulement après stabilisation du modèle `workspace_id`, rôles et permissions.

## Emission d'événements

Deux fonctions existent :

- `emitEvent` : persiste l'événement et peut lever une erreur.
- `safeEmitEvent` : tente de persister l'événement, logge l'échec, mais ne casse jamais le flux métier.

Règle de production :

```txt
Business flow success != Event persistence success
```

Pour les routes existantes, utiliser uniquement `safeEmitEvent` quand l'instrumentation sera branchée.

## Conventions de nommage

Format :

```txt
domain.entity.action
```

Exemples :

```txt
agent.run.started
agent.run.completed
agent.run.failed
newsletter.sent
source.scraped
trend.created
```

## Server-only

Tous les modules dans `src/server` sont réservés au serveur.

Les modules sensibles incluent explicitement :

```ts
import "server-only";
```

Les composants React client ne doivent jamais importer `@/server/*`.


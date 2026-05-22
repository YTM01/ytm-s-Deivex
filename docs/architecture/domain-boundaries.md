# Domain Boundaries

## Principe

La plateforme suit une architecture modulaire alignée avec le Master Creation Blueprint.

Les domaines doivent rester découplés afin de préparer les futures couches event-driven, queue, analytics, billing et multi-tenant.

## Structure serveur

```txt
src/server/
  core/
  contracts/
  events/
  domains/
    ingestion/
    agents/
    trends/
    delivery/
    strategy/
    admin/
  queue/
  observability/
```

## Règles d'import

Autorisé :

```txt
app/api/* -> src/server/*
src/server/domains/* -> src/server/core
src/server/domains/* -> src/server/contracts
src/server/domains/* -> src/server/events
src/server/events -> src/server/core
src/server/observability -> src/server/core
```

Interdit :

```txt
components/* -> src/server/*
src/server/core -> src/server/domains/*
src/server/core -> src/server/events/*
src/server/events -> src/server/domains/*
src/server/domains/a -> src/server/domains/b
```

## Domaines

| Domaine | Responsabilité |
|---|---|
| `ingestion` | sources, scraping, raw items futurs |
| `agents` | agent runs, orchestration, prompts, outputs IA |
| `trends` | tendances, scoring, snapshots futurs |
| `delivery` | newsletters, emails, notifications futures |
| `strategy` | projects, conversations, deliverables |
| `admin` | supervision, contrôle, modération |

## Contrats stables

Les contrats partagés serveur doivent vivre dans :

```txt
src/server/contracts
```

Les contrats événementiels doivent vivre dans :

```txt
src/server/events
```

Les types publics utilisés par le frontend restent dans :

```txt
src/types
src/lib/api.ts
```

## Règle anti-couplage

Un domaine ne doit pas appeler directement un autre domaine.

Si une interaction devient nécessaire, elle doit passer par :

- un événement ;
- un contrat partagé ;
- une API route/server action explicite ;
- ou un service d'orchestration dédié.


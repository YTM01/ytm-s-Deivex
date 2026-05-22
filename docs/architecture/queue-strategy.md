# Queue Strategy

## Objectif

Préparer l'intégration future d'un système de queue sans créer de worker réel maintenant.

La fondation actuelle ne traite aucun job.

## Futur modèle

Statuts prévus :

```txt
pending
processing
succeeded
failed
dead
```

Chaque job devra inclure :

- `id` ;
- `type` ;
- `status` ;
- `payload` ;
- `attempts` ;
- `max_attempts` ;
- `correlation_id` ;
- `causation_id` ;
- `scheduled_at` ;
- `started_at` ;
- `completed_at` ;
- `last_error`.

## Retry

Politique par défaut :

```txt
maxAttempts: 3
baseDelayMs: 1000
maxDelayMs: 30000
jitterRatio: 0.2
```

Erreurs retryables :

```txt
408, 425, 429, 500, 502, 503, 504
```

Erreurs non retryables :

- validation ;
- auth ;
- permission ;
- payload invalide ;
- ressource inexistante définitive.

## Supabase/Postgres futur

Quand une vraie table `jobs` sera créée, les workers devront utiliser un claim atomique avec :

```sql
FOR UPDATE SKIP LOCKED
```

Cela permet à plusieurs workers de traiter la queue sans se bloquer mutuellement.

## Interdiction actuelle

Dans cette phase :

- aucun worker réel ;
- aucun cron job nouveau ;
- aucune intégration route existante ;
- aucun changement de comportement métier.


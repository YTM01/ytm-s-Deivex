# Error Handling Strategy

## Objectif

Standardiser les erreurs serveur sans modifier les contrats API existants.

La fondation introduit une hiérarchie `AppError`, mais les routes existantes ne sont pas refactorées automatiquement.

## Familles d'erreurs

```txt
AppError
ValidationAppError
AuthAppError
PermissionAppError
NotFoundAppError
ConflictAppError
RateLimitAppError
ExternalServiceAppError
DatabaseAppError
```

## Règles

- Une erreur de validation retourne une erreur 400.
- Une erreur d'auth retourne 401.
- Une erreur de permission retourne 403.
- Une ressource introuvable retourne 404.
- Un conflit retourne 409.
- Un rate limit retourne 429.
- Un provider externe instable retourne une erreur retryable.
- Une erreur base de données doit être loggée avec un `correlation_id` quand disponible.

## Events

Les erreurs d'émission d'événement ne doivent jamais casser le flux métier si `safeEmitEvent` est utilisé.

Exemple de règle :

```txt
newsletter.sent échoue à être persisté dans events
=> logger.warn
=> newsletter envoyée reste valide
=> API existante ne change pas de comportement
```

## Redaction

Les logs ne doivent pas exposer :

- tokens ;
- secrets ;
- cookies ;
- emails ;
- destinataires ;
- provider responses brutes sensibles.

Utiliser les helpers de redaction dans `src/server/core/redact.ts`.

`src/server/observability/redact.ts` reste disponible comme façade d'observabilité, mais la logique de redaction vit dans `core` pour éviter que `core/logger` dépende d'un module plus haut niveau.

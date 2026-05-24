# Smart Alerts

Smart Alerts ajoute une fondation backend de notifications intelligentes dans le bounded context Delivery.

Le systeme est volontairement separe des newsletters, de Today Brief, de Content Studio, des trends existantes et des opportunities. Il lit les sources existantes en read-only, cree ses propres notifications, historise le rendu envoye et journalise chaque tentative de livraison.

## Scope MVP

Inclus:

- regles d'alerte utilisateur;
- preferences et consentement explicite email;
- evaluation deterministe sur trends et opportunities;
- deduplication;
- plafonds anti-spam;
- notifications historisees;
- versions de rendu email;
- livraison email via Resend;
- digest daily/weekly;
- retry metadata compatible queue foundation;
- APIs JSON backend-only.

Exclus:

- dashboard complet Smart Alerts;
- Slack/Discord/push;
- workers reels;
- modification des flux newsletters;
- modification des trends/opportunities;
- scoring LLM.

## Data Flow

```txt
alert_preferences + alert_rules
        |
        v
read-only trends / opportunities
        |
        v
deterministic evaluator
        |
        v
dedup + cooldown + daily caps + consent
        |
        v
notifications + notification_versions
        |
        +--> immediate email
        |
        +--> alert_digest_batches
                |
                v
              email digest
```

## Tables

`alert_preferences`

- `email_enabled` et `alerts_enabled_at` forment le consentement explicite;
- contient les limites globales anti-spam;
- prepare le multi-tenant avec `workspace_id`.

`alert_rules`

- decrit les conditions de trigger;
- supporte `trend`, `opportunity` ou `both`;
- le contrat applicatif utilise `source_type`; `source` existe comme alias SQL de compatibilite pour les inserts manuels;
- porte les seuils, categories, keywords, cooldown et frequency.

`notifications`

- contient chaque alerte candidate;
- `explanation_data` stocke les rules matchees, thresholds, scores, categories et contexte;
- `dedup_hash` evite les doublons actifs;
- `idempotency_key` prepare les workers futurs.

`notification_versions`

- historise le rendu envoye;
- stocke `rendered_subject`, `rendered_body`, `render_version` et `input_hash`;
- permet de comprendre exactement ce qui a ete envoye.

`alert_deliveries`

- journalise chaque tentative email;
- stocke provider response, erreur, recipients et provider id;
- contient `retry_policy_version`, `retry_reason`, `max_attempts`.

`alert_digest_batches`

- regroupe les notifications daily/weekly;
- permet une future queue de digest sans changer les contrats.

## Anti-Spam

Les garde-fous appliques avant livraison:

- consentement explicite obligatoire;
- `max_alerts_per_day` par preference utilisateur;
- `max_notifications_per_day` par rule;
- `cooldown_minutes` par rule;
- deduplication par user/rule/source/window;
- quiet hours pour repousser les notifications immediates;
- suppression des deliveries sans recipient actif.

## APIs

User APIs:

- `GET /api/alert-rules`
- `POST /api/alert-rules`
- `PATCH /api/alert-rules/[id]`
- `DELETE /api/alert-rules/[id]`
- `GET /api/alert-preferences`
- `PATCH /api/alert-preferences`
- `GET /api/notifications`
- `POST /api/notifications/[id]/read`

Pipeline APIs:

- `POST /api/alerts/evaluate`
- `POST /api/alerts/deliver-immediate`
- `POST /api/alerts/deliver-digests`
- `POST /api/alerts/retry`

Toutes les routes retournent `NextResponse.json(...)`, y compris en erreur.

`POST /api/alerts/evaluate` retourne un objet stable:

- `status: "success" | "suppressed" | "failed"`;
- `evaluation` avec les regles evaluees, notifications creees et raisons de skip;
- `immediate_delivery` avec les livraisons immediates tentees, envoyees, echouees ou supprimees.

La route a un timeout applicatif afin de ne jamais rester bloquee sans reponse.

## Events

Smart Alerts emet uniquement avec `safeEmitEvent`.

Events utilises:

- `alert.triggered`
- `notification.sent`
- `notification.failed`

Un echec d'event ne doit jamais bloquer l'evaluation, la creation de notification ou la livraison.

## Retry Strategy

Le MVP utilise:

- `retry_policy_version = alerts-email-retry-v1`;
- `max_attempts = 3`;
- `retry_reason` pour expliquer l'echec;
- `next_retry_at` pour une future queue/cron.

La route `/api/alerts/retry` rejoue uniquement les deliveries `retry_scheduled` arrivees a echeance.

## Boundaries

Autorise:

- lecture de `trends`;
- lecture de `opportunities`, `opportunity_scores`, `opportunity_trend_links`;
- lecture de `newsletter_recipients` uniquement comme liste email MVP apres consentement alerts.

Interdit:

- update/delete sur trends;
- update/delete sur opportunities;
- reutilisation des logs newsletter;
- mutation Today Brief, Content Studio, analyzer ou writer;
- import de `src/server` dans des composants client.

## Future Extensions

- dashboard Smart Alerts;
- cron global avec service role;
- Slack/Discord;
- mobile push;
- unsubscribe par canal;
- workspace/team rules;
- RBAC;
- queue worker dedie.

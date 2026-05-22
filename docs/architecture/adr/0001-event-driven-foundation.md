# ADR 0001 - Passive Event-Driven Foundation

## Statut

Accepté.

## Contexte

Le Master Creation Blueprint définit une évolution vers un OS de veille stratégique capable de soutenir :

- analytics ;
- billing ;
- alertes ;
- orchestration agents ;
- queue system ;
- auditabilité ;
- multi-tenant.

Le projet actuel dispose déjà de tables métier et d'observabilité partielle via `agent_runs` et `newsletter_email_logs`, mais pas d'event log générique.

## Décision

Créer une fondation passive :

- dossier `src/server` server-only ;
- contrats Zod ;
- table `events` ;
- `emitEvent` ;
- `safeEmitEvent` non bloquant ;
- conventions de nommage ;
- docs d'architecture ;
- queue contracts sans worker réel.

## Conséquences positives

- Prépare analytics et billing sans refactor lourd.
- Rend les futurs workflows auditables.
- Crée une base commune pour agents, notifications et queues.
- Préserve les routes et contrats API existants.
- Évite de coupler les domaines prématurément.

## Contraintes

- Aucun composant client ne doit importer `@/server/*`.
- RLS est activée sur `events`.
- Aucune policy utilisateur permissive n'est créée.
- Les erreurs d'événements ne doivent pas casser le métier si `safeEmitEvent` est utilisé.

## Alternatives rejetées

### Brancher immédiatement tous les événements

Rejeté car trop intrusif et risqué pour les routes existantes.

### Créer une queue réelle dès maintenant

Rejeté car le blueprint demande une fondation passive avant workers.

### Stocker analytics dans chaque table métier

Rejeté car cela créerait du couplage et rendrait le billing futur plus fragile.


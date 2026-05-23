-- ============================================================================
-- YTM VEILLE - Smart Alerts
-- Backend-only notification foundation with consent, batching, history and retry metadata.
-- ============================================================================

create table if not exists alert_preferences (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null unique,
  email_enabled boolean not null default false,
  alerts_enabled_at timestamptz null,
  default_digest_frequency text not null default 'daily'
    check (default_digest_frequency in ('immediate', 'daily', 'weekly')),
  timezone text not null default 'Europe/Paris',
  quiet_hours jsonb not null default '{"enabled": false}',
  max_alerts_per_day integer not null default 5 check (max_alerts_per_day >= 0 and max_alerts_per_day <= 50),
  min_interval_minutes integer not null default 120 check (min_interval_minutes >= 0),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists alert_rules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  name text not null,
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  source_type text not null default 'both'
    check (source_type in ('trend', 'opportunity', 'both')),
  categories text[] not null default '{}',
  keywords text[] not null default '{}',
  min_score numeric(6, 2) null check (min_score is null or (min_score >= 0 and min_score <= 100)),
  min_france_score numeric(6, 2) null check (min_france_score is null or (min_france_score >= 0 and min_france_score <= 100)),
  min_opportunity_score numeric(6, 2) null check (min_opportunity_score is null or (min_opportunity_score >= 0 and min_opportunity_score <= 100)),
  digest_frequency text not null default 'daily'
    check (digest_frequency in ('immediate', 'daily', 'weekly')),
  channels text[] not null default '{email}',
  cooldown_minutes integer not null default 1440 check (cooldown_minutes >= 0),
  max_notifications_per_day integer not null default 3 check (max_notifications_per_day >= 0 and max_notifications_per_day <= 50),
  last_evaluated_at timestamptz null,
  last_triggered_at timestamptz null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  alert_rule_id uuid null references alert_rules(id) on delete set null,
  source_type text not null check (source_type in ('trend', 'opportunity')),
  source_id uuid not null,
  title text not null,
  summary text not null,
  reason text not null,
  severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high')),
  status text not null default 'pending'
    check (status in ('pending', 'batched', 'sent', 'failed', 'suppressed', 'read')),
  explanation_data jsonb not null default '{}',
  dedup_hash text not null,
  idempotency_key text not null,
  scheduled_for timestamptz not null default now(),
  sent_at timestamptz null,
  read_at timestamptz null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists notification_versions (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references notifications(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  rendered_subject text not null,
  rendered_body text not null,
  render_version text not null,
  input_hash text not null,
  created_at timestamptz not null default now(),
  unique (notification_id, version_number)
);

create table if not exists alert_digest_batches (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  digest_frequency text not null check (digest_frequency in ('daily', 'weekly')),
  window_start timestamptz not null,
  window_end timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed')),
  notification_ids uuid[] not null default '{}',
  scheduled_for timestamptz not null,
  sent_at timestamptz null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  user_id uuid not null,
  alert_rule_id uuid null references alert_rules(id) on delete set null,
  notification_id uuid null references notifications(id) on delete set null,
  digest_batch_id uuid null references alert_digest_batches(id) on delete set null,
  channel text not null default 'email' check (channel in ('email')),
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'suppressed', 'retry_scheduled')),
  provider text not null default 'resend',
  provider_message_id text null,
  recipients text[] not null default '{}',
  recipient_count integer not null default 0 check (recipient_count >= 0),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  max_attempts integer not null default 3 check (max_attempts > 0),
  retry_policy_version text not null default 'alerts-email-retry-v1',
  retry_reason text null,
  next_retry_at timestamptz null,
  idempotency_key text not null,
  error_message text null,
  provider_response jsonb null,
  metadata jsonb not null default '{}',
  attempted_at timestamptz null,
  sent_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (notification_id is not null and digest_batch_id is null)
    or
    (notification_id is null and digest_batch_id is not null)
  )
);

create index if not exists idx_alert_preferences_user
  on alert_preferences(user_id);

create index if not exists idx_alert_rules_user_status
  on alert_rules(user_id, status, updated_at desc)
  where deleted_at is null;

create index if not exists idx_alert_rules_evaluation
  on alert_rules(status, source_type, last_evaluated_at)
  where deleted_at is null;

create index if not exists idx_notifications_user_status
  on notifications(user_id, status, scheduled_for desc);

create index if not exists idx_notifications_rule_source
  on notifications(alert_rule_id, source_type, source_id);

create unique index if not exists uniq_notifications_dedup_active
  on notifications(user_id, dedup_hash)
  where status in ('pending', 'batched', 'sent');

create index if not exists idx_notification_versions_notification_created
  on notification_versions(notification_id, created_at desc);

create index if not exists idx_alert_digest_batches_user_status
  on alert_digest_batches(user_id, status, scheduled_for);

create unique index if not exists uniq_alert_digest_batches_window
  on alert_digest_batches(user_id, digest_frequency, window_start, window_end)
  where status in ('pending', 'sent');

create index if not exists idx_alert_deliveries_retry
  on alert_deliveries(status, next_retry_at)
  where status = 'retry_scheduled';

create index if not exists idx_alert_deliveries_user_created
  on alert_deliveries(user_id, created_at desc);

create unique index if not exists uniq_alert_deliveries_idempotency
  on alert_deliveries(idempotency_key);

drop trigger if exists trg_alert_preferences_updated_at on alert_preferences;
create trigger trg_alert_preferences_updated_at
  before update on alert_preferences
  for each row
  execute function set_updated_at();

drop trigger if exists trg_alert_rules_updated_at on alert_rules;
create trigger trg_alert_rules_updated_at
  before update on alert_rules
  for each row
  execute function set_updated_at();

drop trigger if exists trg_notifications_updated_at on notifications;
create trigger trg_notifications_updated_at
  before update on notifications
  for each row
  execute function set_updated_at();

drop trigger if exists trg_alert_digest_batches_updated_at on alert_digest_batches;
create trigger trg_alert_digest_batches_updated_at
  before update on alert_digest_batches
  for each row
  execute function set_updated_at();

drop trigger if exists trg_alert_deliveries_updated_at on alert_deliveries;
create trigger trg_alert_deliveries_updated_at
  before update on alert_deliveries
  for each row
  execute function set_updated_at();

alter table alert_preferences enable row level security;
alter table alert_rules enable row level security;
alter table notifications enable row level security;
alter table notification_versions enable row level security;
alter table alert_digest_batches enable row level security;
alter table alert_deliveries enable row level security;

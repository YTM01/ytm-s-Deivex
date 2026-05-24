-- ============================================================================
-- YTM VEILLE - Smart Alerts source alias compatibility
-- Keeps migration history intact while supporting manual SQL using `source`.
-- ============================================================================

alter table alert_rules
  add column if not exists source text not null default 'both'
    check (source in ('trend', 'opportunity', 'both'));

update alert_rules
set source = source_type
where source is distinct from source_type;

create or replace function public.sync_alert_rule_source_fields()
returns trigger
language plpgsql
as $$
begin
  if new.source is not null
     and (new.source_type is null or new.source_type = 'both')
     and new.source <> new.source_type then
    new.source_type := new.source;
  elsif new.source_type is not null
        and (new.source is null or new.source = 'both')
        and new.source_type <> new.source then
    new.source := new.source_type;
  elsif new.source is null and new.source_type is not null then
    new.source := new.source_type;
  elsif new.source_type is null and new.source is not null then
    new.source_type := new.source;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_alert_rules_sync_source_fields on alert_rules;
create trigger trg_alert_rules_sync_source_fields
  before insert or update of source, source_type on alert_rules
  for each row
  execute function public.sync_alert_rule_source_fields();

comment on column alert_rules.source is 'Compatibility alias for source_type. Prefer source_type in application code.';

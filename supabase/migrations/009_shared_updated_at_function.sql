-- ============================================================================
-- Shared updated_at trigger helper
-- Reusable by future migrations and compatible with existing triggers.
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

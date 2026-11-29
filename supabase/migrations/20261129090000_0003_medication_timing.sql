-- D32: medication_taken (boolean) becomes medication_timing ('sebelum' | 'sesudah' | null).
-- Old true means the reading was taken after the pill, so it maps to 'sesudah'. Old false cannot
-- tell "not yet" from "takes no medication", so it maps to null (plan R44).
-- The old column stays until 0004, so the code from before this change still saves during a deploy.
alter table public.readings
  add column medication_timing text check (medication_timing in ('sebelum', 'sesudah'));

-- The backfill is a schema change, not a user edit: keep updated_at as it was.
alter table public.readings disable trigger readings_set_updated_at;
update public.readings set medication_timing = 'sesudah' where medication_taken;
alter table public.readings enable trigger readings_set_updated_at;


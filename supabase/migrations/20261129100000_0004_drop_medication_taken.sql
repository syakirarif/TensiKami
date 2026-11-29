-- Run after the code that reads medication_timing is live (D32). Nothing reads medication_taken any more.
alter table public.readings drop column medication_taken;

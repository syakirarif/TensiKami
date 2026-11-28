-- current_date is UTC, so a baby born "today" in WIB (UTC+7) was refused from 00:00 to 07:00.
-- The app checks the exact date in the account zone; the database only needs to stop far-future dates.
alter table public.profiles drop constraint profiles_birth_date_check;
alter table public.profiles add constraint profiles_birth_date_check
  check (birth_date between '1900-01-01' and current_date + 1);

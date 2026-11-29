-- D11: pg_cron calls /api/cron/reminders every minute (Vercel Hobby cron runs once a day).
-- The URL and the Bearer secret live in Vault per environment (README "Pengingat: pg_cron dan Vault"),
-- never in this file. Until both secrets exist the job does nothing.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'tensikami-reminders',
  '* * * * *',
  $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    -- The default 2000 ms is shorter than the route may take (D11).
    timeout_milliseconds := 10000
  )
  where exists (select 1 from vault.decrypted_secrets where name = 'reminders_url')
    and exists (select 1 from vault.decrypted_secrets where name = 'cron_secret');
  $job$
);

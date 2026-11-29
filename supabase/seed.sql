-- Local development only (npm run db:reset). Never run against a remote project:
-- the passwords are public in README.md. Production users are created as described there.
do $$
declare
  seed record;
  user_id uuid;
begin
  for seed in
    select * from (values
      ('admin_lokal', 'Admin', 'admin', 'dev-admin-123'),
      ('siti', 'Siti', 'user', 'dev-siti-123'),
      ('budi', 'Budi', 'user', 'dev-budi-123')
    ) as s (username, display_name, role, password)
  loop
    user_id := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', user_id, 'authenticated', 'authenticated',
      seed.username || '@tensikami.invalid',
      extensions.crypt(seed.password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', ''
    );

    insert into auth.identities (
      provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    ) values (
      user_id::text, user_id,
      jsonb_build_object('sub', user_id::text, 'email', seed.username || '@tensikami.invalid', 'email_verified', true),
      'email', now(), now(), now()
    );

    -- The app_users trigger creates the default profile from display_name.
    insert into public.app_users (id, username, display_name, role, must_change_password)
    values (user_id, seed.username, seed.display_name, seed.role, false);
  end loop;
end $$;

-- Pengingat (D11), local only: pg_cron in Docker calls npm run dev / next start on the host.
-- The cron secret is public here like the passwords above; put the same value in .env.local CRON_SECRET.
select vault.create_secret('http://host.docker.internal:3000/api/cron/reminders', 'reminders_url');
select vault.create_secret('dev-cron-secret-local-only', 'cron_secret');

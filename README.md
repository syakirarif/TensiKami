# TensiKami

Blood pressure history tracker. Plan and decisions live in `.claude/docs/devplan/devplan-tensikami.md`, product requirements in `.claude/docs/prd/prd-tensikami.md`, design direction in `DESIGN.md`.

## Local setup

Requires Node 26.x, npm 11, and Docker.

1. `npm install`
2. Copy `.env.example` to `.env.local`, fill it with **local stack** values (`npx supabase status -o env`). Used by dev, build, start, test, and e2e. `npm run test:db` refuses remote URLs. Production keys are stored in `.env.prod` (not loaded by Next.js; the values the app uses live in Vercel). Do not commit either.
3. `npx supabase start` then `npm run db:reset`
4. `npm run dev`

Local users from `supabase/seed.sql` (recreated by `npm run db:reset`). These passwords are for the local stack only and are never used on remote:

| Username      | Password        | Role  |
| ------------- | --------------- | ----- |
| `admin_lokal` | `dev-admin-123` | admin |
| `siti`        | `dev-siti-123`  | user  |
| `budi`        | `dev-budi-123`  | user  |

E2E (`npm run test:e2e`) needs a reset local stack and `npm run build`. Playwright runs with 1 worker; the reason is in `playwright.config.ts`.

Install the pre-push hook once per machine: `npm run hooks:install` (points `core.hooksPath` at `.githooks`). After that, `git push` runs `npm run verify` and `npm audit --audit-level=high`, and is rejected if either fails. Skip once with `git push --no-verify`.

Local quality gates (no CI, decision D29): `npm run verify`, `npm run test:db` (run from PowerShell), and `npm audit --audit-level=high` before the last commit of each phase.

## Remote setup

Supabase (project `TensiKami`, Singapore, Free plan):

1. `npx supabase login`
2. `npx supabase link --project-ref <ref>` (Project Settings > General > Reference ID)
3. `npx supabase db push --remote`. CLI 3.4.0 uses the local stack by default, so the `--remote` flag is required.
4. Authentication > Sign In / Providers: turn off "Allow new users to sign up".
5. Authentication > URL Configuration: Site URL and Redirect URLs contain the production domain.
6. Check that sign-up is rejected (must be status 422):

   ```powershell
   $body = @{ email = "x@tensikami.invalid"; password = "Tes-12345678" } | ConvertTo-Json
   try { Invoke-RestMethod -Method Post -Uri "https://<project-ref>.supabase.co/auth/v1/signup" -Headers @{ apikey = "<publishable-key>" } -ContentType "application/json" -Body $body; "AKUN TERBUAT" } catch { $_.Exception.Response.StatusCode.value__ }
   ```

7. Advisors > Security Advisor: 0 errors. The two `SECURITY DEFINER` warnings (`is_admin`, `rls_auto_enable`) are accepted, with the reason in the plan log.

Vercel (project connected to the GitHub repo, Hobby plan):

1. Settings > Build and Deployment: Node.js 26.x, Function Region `sin1` (a single region).
2. Settings > Environment Variables: only Production is filled (Supabase keys and `USERNAME_EMAIL_DOMAIN`). Preview and Development deliberately have no Supabase variables so they never touch the production database.
3. Settings > Deployment Protection: Vercel Authentication on (Standard Protection). Preview URLs require a Vercel login. Production stays public until there is real health data; lock it down before that.
4. Production: `https://tensikami.vercel.app`.

## First admin in production

There is no public sign-up and `seed.sql` is local only. The first admin is created manually, once:

1. Supabase Dashboard `TensiKami` > Authentication > Users > Add user > Create new user.
   - Email: `<username>@<USERNAME_EMAIL_DOMAIN>` (the Production env value in Vercel), e.g. `syakir@tensikami.invalid`.
   - Password: generate in a password manager, minimum 8 characters.
   - Tick "Auto Confirm User".
2. Copy the User UID from the user list.
3. SQL Editor, run (replace the values in `<>`; username lowercase letters, digits, or `_`, 3 to 20 characters):

   ```sql
   insert into public.app_users (id, username, display_name, role, must_change_password)
   values ('<user-uid>', '<username>', '<display name>', 'admin', false);
   ```

   A trigger creates the default profile from the display name.

4. Open `https://tensikami.vercel.app/login`, sign in with the username and password from before.

Reset an admin password if forgotten (no email, PRD §14), in the SQL Editor:

```sql
update auth.users
set encrypted_password = extensions.crypt('<new password>', extensions.gen_salt('bf'))
where email = '<username>@<USERNAME_EMAIL_DOMAIN>';
```

If an account is locked after 5 failed attempts, wait 15 minutes or delete the record: `delete from public.login_attempts where username = '<username>';`

Vercel Production must contain `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (used by the login attempt limiter), and `USERNAME_EMAIL_DOMAIN`. If `SUPABASE_SECRET_KEY` or `USERNAME_EMAIL_DOMAIN` is empty, the page still renders but login fails with "Gagal masuk. Coba lagi.". If the other Supabase keys are empty, the page returns an error.

## Reminders: push, pg_cron, and Vault

Reminders are sent by the pg_cron job `tensikami-reminders` (migration `0005_cron.sql`), which calls `POST /api/cron/reminders` every minute with `Authorization: Bearer <CRON_SECRET>`. The URL and secret are stored in Supabase Vault, never in a migration or the repo. Until both secrets exist, the job sends nothing.

VAPID keys are generated once per environment: `npx web-push generate-vapid-keys`. Changing the VAPID keys invalidates all existing subscriptions; every phone must press "Aktifkan notifikasi" again.

Local (`npm run db:reset` creates the secrets from `seed.sql`):

1. `.env.local`: fill `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:` or an https URL), and `CRON_SECRET=dev-cron-secret-local-only` (the same value as in `seed.sql`).
2. Run `npm run dev` or `npm run start` on port 3000. pg_cron in Docker calls `http://host.docker.internal:3000/api/cron/reminders`.
3. Check: `docker exec supabase_db_tensikami psql -U postgres -c "select status_code, content, created from net._http_response order by created desc limit 5;"` must contain 200.

Production (owner, once):

1. Create a random `CRON_SECRET` (at least 32 bytes), e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
2. Vercel > Settings > Environment Variables (Production): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`. Redeploy.
3. `npx supabase db push --remote` (migration `0005_cron.sql`).
4. Supabase SQL Editor, fill the values in `<>`:

   ```sql
   select vault.create_secret('https://tensikami.vercel.app/api/cron/reminders', 'reminders_url');
   select vault.create_secret('<CRON_SECRET same as Vercel>', 'cron_secret');
   ```

5. Wait 1 to 2 minutes, then check that `select status_code, error_msg, created from net._http_response order by created desc limit 20;` contains 200. A 401 means the Vault and Vercel secrets differ.

Rotating `CRON_SECRET`: change it in Vercel and redeploy, then `select vault.update_secret((select id from vault.secrets where name = 'cron_secret'), '<new secret>');`. Between the two steps, cron returns 401 and reminders are delayed.

## AI analysis: Gemini

Analysis uses the Gemini API free tier from Google AI Studio, without billing (plan D16). The key lives only on the server (`lib/gemini.ts`, `server-only`).

Production (owner, once):

1. Google AI Studio > Get API key: create a key in a project without billing.
2. AI Studio > rate limit page: pick a stable Flash model available on the free tier. Use a fixed ID, not the `-latest` alias.
3. Vercel > Settings > Environment Variables (Production): `GEMINI_API_KEY` and `GEMINI_MODEL`. Do not set `GEMINI_FAKE`: in Vercel production the value `1` makes the route fail. Redeploy.
4. Sign in with a test profile (test data, not family data), open Beranda, create 1 analysis. Check DevTools > Sources: search `AIza`, there must be no hits.

Local and e2e: `GEMINI_FAKE=1` returns a fixed answer without calling Gemini. `playwright.config.ts` sets it for the e2e server; a self-run server for e2e also needs that value.

Changing the model: change `GEMINI_MODEL` in Vercel and redeploy. Old analyses still display; the `ai_insights.model` column records the model that created them.

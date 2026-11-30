# TensiKami

Pencatat riwayat tensi darah. Rencana dan keputusan ada di `.claude/docs/devplan/devplan-tensikami.md`, kebutuhan produk di `.claude/docs/prd/prd-tensikami.md`, arah desain di `DESIGN.md`.

## Setup lokal

Butuh Node 26.x, npm 11, dan Docker.

1. `npm install`
2. Salin `.env.example` ke `.env.local`, isi dengan nilai **stack lokal** (`npx supabase status -o env`). Dipakai dev, build, start, test, dan e2e. `npm run test:db` menolak URL remote. Kunci production disimpan di `.env.prod` (tidak dimuat Next.js; nilai yang dipakai aplikasi ada di Vercel). Jangan commit keduanya.
3. `npx supabase start` lalu `npm run db:reset`
4. `npm run dev`

User lokal dari `supabase/seed.sql` (dibuat ulang oleh `npm run db:reset`). Password ini hanya untuk stack lokal dan tidak pernah dipakai di remote:

| Username      | Password        | Peran |
| ------------- | --------------- | ----- |
| `admin_lokal` | `dev-admin-123` | admin |
| `siti`        | `dev-siti-123`  | user  |
| `budi`        | `dev-budi-123`  | user  |

E2E (`npm run test:e2e`) butuh stack lokal yang sudah di-reset dan `npm run build`. Playwright berjalan dengan 1 worker; alasannya ada di `playwright.config.ts`.

Pasang hook pre-push sekali per mesin: `npm run hooks:install` (mengarahkan `core.hooksPath` ke `.githooks`). Sesudahnya `git push` menjalankan `npm run verify` dan `npm audit --audit-level=high`, dan ditolak jika salah satunya gagal. Lewati sekali dengan `git push --no-verify`.

Gerbang kualitas lokal (tanpa CI, keputusan D29): `npm run verify`, `npm run test:db` (jalankan dari PowerShell), dan `npm audit --audit-level=high` sebelum commit terakhir tiap fase.

## Setup remote

Supabase (project `TensiKami`, Singapura, paket Free):

1. `npx supabase login`
2. `npx supabase link --project-ref <ref>` (Project Settings > General > Reference ID)
3. `npx supabase db push --remote`. CLI 3.4.0 memakai stack lokal secara default, jadi flag `--remote` wajib.
4. Authentication > Sign In / Providers: matikan "Allow new users to sign up".
5. Authentication > URL Configuration: Site URL dan Redirect URLs berisi domain produksi.
6. Cek sign-up ditolak (harus status 422):

   ```powershell
   $body = @{ email = "x@tensikami.invalid"; password = "Tes-12345678" } | ConvertTo-Json
   try { Invoke-RestMethod -Method Post -Uri "https://<project-ref>.supabase.co/auth/v1/signup" -Headers @{ apikey = "<publishable-key>" } -ContentType "application/json" -Body $body; "AKUN TERBUAT" } catch { $_.Exception.Response.StatusCode.value__ }
   ```

7. Advisors > Security Advisor: 0 error. Dua warning `SECURITY DEFINER` (`is_admin`, `rls_auto_enable`) diterima, alasannya ada di log rencana.

Vercel (project terhubung ke repo GitHub, plan Hobby):

1. Settings > Build and Deployment: Node.js 26.x, Function Region `sin1` (satu region saja).
2. Settings > Environment Variables: hanya Production yang diisi (kunci Supabase dan `USERNAME_EMAIL_DOMAIN`). Preview dan Development sengaja tanpa variabel Supabase agar tidak menyentuh database produksi.
3. Settings > Deployment Protection: Vercel Authentication aktif (Standard Protection). URL preview meminta login Vercel. Production tetap publik sampai ada data kesehatan nyata; kunci sebelum itu.
4. Produksi: `https://tensikami.vercel.app`.

## Admin pertama di produksi

Tidak ada pendaftaran publik dan `seed.sql` hanya untuk lokal. Admin pertama dibuat manual satu kali:

1. Supabase Dashboard `TensiKami` > Authentication > Users > Add user > Create new user.
   - Email: `<username>@<USERNAME_EMAIL_DOMAIN>` (nilai env Production di Vercel), contoh `syakir@tensikami.invalid`.
   - Password: buat di password manager, minimal 8 karakter.
   - Centang "Auto Confirm User".
2. Salin User UID dari daftar user.
3. SQL Editor, jalankan (ganti nilai dalam `<>`; username huruf kecil, angka, atau `_`, 3 sampai 20 karakter):

   ```sql
   insert into public.app_users (id, username, display_name, role, must_change_password)
   values ('<user-uid>', '<username>', '<nama tampilan>', 'admin', false);
   ```

   Trigger membuat profil default dari nama tampilan.

4. Buka `https://tensikami.vercel.app/login`, masuk dengan username dan password tadi.

Reset password admin jika lupa (tanpa email, PRD §14), di SQL Editor:

```sql
update auth.users
set encrypted_password = extensions.crypt('<password baru>', extensions.gen_salt('bf'))
where email = '<username>@<USERNAME_EMAIL_DOMAIN>';
```

Jika akun terkunci karena 5 percobaan gagal, tunggu 15 menit atau hapus catatannya: `delete from public.login_attempts where username = '<username>';`

Vercel Production wajib berisi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (dipakai pembatas percobaan login), dan `USERNAME_EMAIL_DOMAIN`. Jika `SUPABASE_SECRET_KEY` atau `USERNAME_EMAIL_DOMAIN` kosong, halaman tetap tampil tetapi login gagal dengan "Gagal masuk. Coba lagi.". Jika kunci Supabase lainnya kosong, halaman membalas error.

## Pengingat: push, pg_cron, dan Vault

Pengingat dikirim oleh job pg_cron `tensikami-reminders` (migrasi `0005_cron.sql`) yang memanggil `POST /api/cron/reminders` tiap menit dengan `Authorization: Bearer <CRON_SECRET>`. URL dan secret disimpan di Supabase Vault, tidak pernah di migrasi atau repo. Selama kedua secret belum ada, job tidak mengirim apa pun.

Kunci VAPID dibuat sekali per environment: `npx web-push generate-vapid-keys`. Mengganti kunci VAPID membuat semua subscription lama tidak berlaku; setiap HP harus menekan "Aktifkan notifikasi" lagi.

Lokal (`npm run db:reset` membuat secret dari `seed.sql`):

1. `.env.local`: isi `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:` atau URL https), dan `CRON_SECRET=dev-cron-secret-local-only` (nilai yang sama dengan `seed.sql`).
2. Jalankan `npm run dev` atau `npm run start` di port 3000. pg_cron di Docker memanggil `http://host.docker.internal:3000/api/cron/reminders`.
3. Cek: `docker exec supabase_db_tensikami psql -U postgres -c "select status_code, content, created from net._http_response order by created desc limit 5;"` harus berisi 200.

Produksi (owner, sekali):

1. Buat `CRON_SECRET` acak (minimal 32 byte), contoh `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
2. Vercel > Settings > Environment Variables (Production): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`. Deploy ulang.
3. `npx supabase db push --remote` (migrasi `0005_cron.sql`).
4. Supabase SQL Editor, isi nilai dalam `<>`:

   ```sql
   select vault.create_secret('https://tensikami.vercel.app/api/cron/reminders', 'reminders_url');
   select vault.create_secret('<CRON_SECRET yang sama dengan Vercel>', 'cron_secret');
   ```

5. Tunggu 1 sampai 2 menit, lalu cek `select status_code, error_msg, created from net._http_response order by created desc limit 20;` berisi 200. 401 berarti secret Vault dan Vercel berbeda.

Rotasi `CRON_SECRET`: ganti di Vercel dan deploy, lalu `select vault.update_secret((select id from vault.secrets where name = 'cron_secret'), '<secret baru>');`. Di antara kedua langkah, cron membalas 401 dan pengingat tertunda.

## Analisis AI: Gemini

Analisis memakai Gemini API free tier dari Google AI Studio, tanpa billing (rencana D16). Kunci hanya di server (`lib/gemini.ts`, `server-only`).

Produksi (owner, sekali):

1. Google AI Studio > Get API key: buat kunci di project tanpa billing.
2. AI Studio > halaman rate limit: pilih model Flash stabil yang tersedia di free tier. Pakai ID tetap, bukan alias `-latest`.
3. Vercel > Settings > Environment Variables (Production): `GEMINI_API_KEY` dan `GEMINI_MODEL`. Jangan isi `GEMINI_FAKE`: di produksi Vercel nilai `1` membuat route gagal. Deploy ulang.
4. Login dengan profil uji (data uji, bukan data keluarga), buka Beranda, buat 1 analisis. Cek DevTools > Sources: cari `AIza`, harus tanpa hasil.

Lokal dan e2e: `GEMINI_FAKE=1` memberi jawaban tetap tanpa memanggil Gemini. `playwright.config.ts` mengisinya untuk server e2e; server yang dijalankan sendiri untuk e2e juga butuh nilai itu.

Mengganti model: ubah `GEMINI_MODEL` di Vercel dan deploy ulang. Analisis lama tetap tampil; kolom `ai_insights.model` mencatat model pembuatnya.

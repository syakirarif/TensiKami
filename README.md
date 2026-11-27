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

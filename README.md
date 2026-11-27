# TensiKami

Pencatat riwayat tensi darah. Rencana dan keputusan ada di `.claude/docs/devplan/devplan-tensikami.md`, kebutuhan produk di `.claude/docs/prd/prd-tensikami.md`, arah desain di `DESIGN.md`.

## Setup lokal

Butuh Node 26.x, npm 11, dan Docker.

1. `npm install`
2. Salin `.env.example` ke `.env.local`, isi nilainya dari dashboard Supabase. Jangan commit `.env.local`. `npm run dev` membaca `.env.development.local` (nilai stack lokal dari `npx supabase status -o env`) di atas `.env.local`, jadi dev tidak menyentuh database remote. `npm run test:db` hanya boleh ke stack lokal: simpan nilai dari `npx supabase status -o env` di `.env.test.local` (tes menolak URL remote).
3. `npx supabase start` lalu `npm run db:reset`
4. `npm run dev`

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

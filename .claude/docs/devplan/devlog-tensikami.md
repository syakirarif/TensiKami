# Development Log: TensiKami

Bagian 11 dari [devplan-tensikami.md](devplan-tensikami.md), dipisah 2026-12-01 supaya rencana muat dibaca sekali. Append-only: entri lama tidak diubah.

Append-only. Newest entry at the bottom. Never edit or delete past entries; correct them with a new entry.

Entry template:

### <YYYY-MM-DD HH:mm> · <Task ID or "Plan"> · <status: started | done | blocked | deviation | gate>
- **Changed:** files or plan sections
- **Evidence:** commands run and their result, test names, screenshots path
- **Decisions / deviations:** what and why (or "none")
- **Next:** the next task ID

### 2026-11-27 00:42 · Plan · done
- **Changed:** `.claude/docs/devplan/devplan-tensiku.md` dibuat (Plan version 1) dari `.claude/docs/prd/prd-tensiku.md` (Draft v1, 2026-11-26) dan `.claude/docs/referensi-konsensus-perhi-2021.md`.
- **Evidence:**
  - `npm view` untuk semua paket bagian 3 (2026-11-27).
  - `npm install --dry-run`: ESLint 9 + eslint-config-next 16.4.6 + TS 6.0.3 bersih; ESLint 10 atau TS 7.0.2 memicu `ERESOLVE overriding peer dependency`.
  - Node schedule dari `nodejs/Release/schedule.json` (v26 LTS 2026-10-28, EOL 2029-04-30); Node v26.13.1 rilis 2026-11-11.
  - Dokumen resmi dibaca: Vercel (versi Node, Hobby, cron), Next.js (support policy, PWA guide, proxy, upgrade v16), Supabase (pricing, pausing, API keys, cron, pg_net, auth admin, SSR Next.js), Google AI Studio (models, rate limits, pricing, terms, regions, structured output).
  - `@google/genai@3.6.1` `dist/genai.d.ts`: `GenerateContentConfig` punya `responseMimeType`, `responseJsonSchema`, `abortSignal`.
  - `web-push@4.0.0`: ESM named exports; issue #1005 dan #1011 dibaca.
  - Lighthouse v12.0.0 release notes: "Lighthouse has removed the PWA category".
  - PDF konsensus halaman 16 (cetak hal. 5) dilihat: ≥ 160 / ≥ 100 dikonfirmasi (R10).
  - Skill dibaca: antislop (+ human, ui, layoutmobile, copywriting checklist), modern-web-guidance (dialog, dark-mode-toggle, respect-os-text-scale, persistent-toast-notifications, install-web-app, forms, performance, security, privacy, accessibility, dark-mode, validate-input-after-interaction), owasp-security, README google/skills (`gemini-api`, `gemini-interactions-api`).
- **Decisions / deviations:** jawaban owner 2026-11-27:
  - US6 tetap Gemini free tier, risiko syarat diterima (D16, R1).
  - Installability US9 lewat DevTools + install nyata (D23, R4).
  - Tambahan keamanan: throttle login (D20), blocklist password umum (D21), keluar menghapus push device + Clear-Site-Data (D22).
  - ESLint 9.39.5 + TypeScript 6.0.3 (D2, D3).
  - shadcn/ui + Radix, ikon Phosphor, recharts 3.11.1 (D19, bagian 3).
  - Asumsi lain yang diambil: D4 (tanpa Supabase client browser), D6 (`lib/data`), D8 dan D9 (sesi, HBPM), D12 (SW tanpa cache data), D13 (`<dialog>` native), D14 (Popover chip), D26 (region Singapura/sin1), D27 (tanpa jsdom), R25 sampai R33.
- **Next:** T0.1

### 2026-11-27 01:00 · T0.1 · done
- **Changed:** tidak ada perubahan versi; bagian 3 tetap.
- **Evidence:**
  - `npm view <pkg> version` untuk 41 paket bagian 3 (+ `create-next-app`, `shadcn`, `lighthouse`): semua sama dengan bagian 3. Terbaru di luar pin: `typescript` 7.0.2 (pin 6.0.3, D2), `eslint` 10.15.0 (pin 9.39.5, D3). `typescript@6.0` terbaru 6.0.3, `eslint@9` terbaru 9.39.5.
  - `npm view typescript-eslint version peerDependencies`: 8.74.0, peer `typescript: '>=4.8.4 <6.1.0'`. TS 7 belum didukung, jadi belum ada opsi upgrade.
  - Peer ESLint di dependency `eslint-config-next@16.4.6`: `eslint-plugin-jsx-a11y@6.10.2` `^9`, `eslint-plugin-react@7.37.5` `^9.7`, `eslint-plugin-import@2.32.0` `^9` (tanpa 10). ESLint 10 masih belum bisa (R19 tetap).
  - `nodejs/Release/schedule.json` (via `fetch` Node; `curl` Git Bash gagal verifikasi CA): v26 Lithium lts 2026-10-28, maintenance 2027-10-20, end 2029-04-30. `nodejs.org/dist/index.json`: v26.13.1 terbaru, tanggal 2026-11-10 (koreksi entri Plan yang menulis 2026-11-11). Lokal `node -v` v26.13.1, `npm -v` 11.20.0.
  - `nextjs.org/support-policy`: 16.x Active LTS (rilis 2025-10-21), Maintenance LTS 2 tahun dari rilis; cocok dengan bagian 3.
- **Decisions / deviations:** none
- **Next:** T0.2

### 2026-11-27 01:06 · T0.2 · done
- **Changed:** `package.json`, `package-lock.json`, `.nvmrc`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `.gitignore`, `.env.example`.
- **Evidence:**
  - `npx create-next-app@16.4.6 . ...` di root ditolak: `Could not create a project called "Tensiku" because of npm naming restrictions: name can no longer contain capital letters`. Scaffold di folder kosong scratchpad (`tensiku`), lalu file konfigurasi dan `app/` disalin ke root. `.claude/`, `.git/`, `CLAUDE.md`, `README.md` tidak disentuh.
  - Flag non-interaktif: `--ts --app --tailwind --eslint --no-src-dir --import-alias "@/*" --use-npm --no-react-compiler --no-cache-components --no-agents-md --no-agent-feedback --disable-git --yes`.
  - `npm ls --depth=0`: next 16.4.6, react/react-dom 19.3.1, typescript 6.0.3, eslint 9.39.5, eslint-config-next 16.4.6, tailwindcss + @tailwindcss/postcss 4.3.5, @types/node 26.6.11, @types/react 19.3.3, @types/react-dom 19.3.0. Semua versi persis tanpa `^`. `npm install`: `found 0 vulnerabilities`.
  - `package.json` `"engines": { "node": "26.x" }`; `.nvmrc` berisi `26`.
  - `npm run build`: `✓ Compiled successfully`, route `/` dan `/_not-found` statis, exit 0. CSS hasil build berisi preflight Tailwind (`box-sizing:border-box`), jadi pipeline PostCSS jalan.
  - `git check-ignore -v`: `.env.local` diabaikan (`.env*`), `.env.example` tidak (`!.env.example`).
- **Decisions / deviations:**
  - Template create-next-app 16.4.6 memakai `@tailwindcss/turbopack` (loader `turbopack.rules`) dan mengaktifkan `cacheComponents: true` + `partialPrefetching: true` secara default dengan `--yes`. Dipakai sesuai bagian 3: `@tailwindcss/postcss` + `postcss.config.mjs`; `@tailwindcss/turbopack` tidak dipasang (opsi upgrade, bukan otomatis). Cache Components dimatikan (`--no-cache-components`) karena rencana (D4, D25: render dinamis per request dengan cookie sesi dan CSP nonce) tidak memakainya.
  - Template versi longgar (`react 19.3.0`, `typescript ^5`, `@types/node ^20`, `eslint ^9`, `tailwindcss 4.3.3`) diganti versi bagian 3.
  - Halaman demo template, font Geist, `public/*.svg`, `app/favicon.ico`, dan README template tidak dibawa. `app/page.tsx` hanya `<main><h1>Tensiku</h1></main>`, `app/layout.tsx` `lang="id"` + title "Tensiku"; token, font, dan tema di T0.13.
  - `.env.example` juga memuat `GEMINI_FAKE` (bagian 6: "semua nama di atas").
  - antislop active: during (global preference).
  - `npm ls` menandai `@emnapi/runtime` extraneous (dependency opsional `@tailwindcss/oxide-wasm32-wasi` di Windows); tidak berdampak.
- **Next:** T0.3

### 2026-11-27 01:08 · T0.3 · done
- **Changed:** `package.json` (scripts, `"type": "module"`, devDependencies prettier 3.10.1, vitest 5.1.2, vite 8.4.0, @playwright/test 1.65.1), `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore` (folder hasil Playwright).
- **Evidence:**
  - `npm run verify` exit 0 (lint, typecheck, format:check, test, build) dengan `lib/smoke.test.ts` (test alias `@/package.json`): `Test Files 1 passed (1)`. Setelah file dihapus, `npm run verify` exit 0 lagi: `No test files found, exiting with code 0`.
  - `npx eslint --print-config app/page.tsx`: 33 aturan `jsx-a11y/*` aktif, `no-noninteractive-element-interactions` memakai opsi preset `strict`. Config: `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript` + `jsxA11y.flatConfigs.strict.rules`.
  - `vitest.config.ts`: project `unit` (`lib/**/*.test.ts`) dan `db` (`tests/db/**/*.test.ts`), alias `@` ke root.
  - `playwright.config.ts`: `chromium-mobile` (Pixel 7, viewport 360x800), `webkit-iphone` (iPhone 15), `webServer` `npm run start`. `npx playwright test --list` memuat config (`Total: 0 tests`, spec pertama di T0.11).
- **Decisions / deviations:**
  - Script `verify` belum memuat `&& npm run check:bundle` karena `scripts/check-bundle.mjs` baru dibuat di T0.4; ditambahkan di T0.4.
  - `@axe-core/playwright` dipasang saat pertama dipakai (T1.5); CLI `supabase` dipasang di T0.6.
  - `passWithNoTests: true` dengan komentar `shortcut:` sampai test unit pertama ada (T1.1), supaya `npm test` di `verify` tidak gagal tanpa file test.
  - `"type": "module"` di `package.json`: menghilangkan peringatan Vite "ESM syntax in a file loaded as CommonJS (vitest.config.ts)" sambil tetap memakai nama file rencana.
  - `eslint-plugin-jsx-a11y` diimpor dari dependency `eslint-config-next` (sudah ter-hoist), tidak ditambahkan ke `package.json`; plugin sudah didaftarkan oleh `core-web-vitals`, hanya aturan `strict` yang ditambahkan.
  - `.prettierignore`: `.claude/`, `package-lock.json`, `lib/database.types.ts` (dokumen owner dan file hasil generate).
- **Next:** T0.4

### 2026-11-27 01:12 · T0.4 · done
- **Changed:** `scripts/check-bundle.mjs` (baru), `package.json` (script `check:bundle`; `verify` sekarang diakhiri `&& npm run check:bundle`).
- **Evidence:**
  - Uji pecah: `app/planted.tsx` (`'use client'`, berisi `TEST_SECRET_PLANTED sb_secret_planted`) diimpor sementara dari `app/page.tsx`. `npm run build` exit 0, lalu `CRON_SECRET=TEST_SECRET_PLANTED npm run check:bundle` exit 1: `.next\static\chunks\3bqxmw0doi9nh.js: CRON_SECRET` dan `.next\static\chunks\3bqxmw0doi9nh.js: prefix sb_secret_`. Nilai secret tidak dicetak, hanya nama.
  - Dikembalikan: `app/planted.tsx` dihapus, `app/page.tsx` dipulihkan; `grep -rn "PLANTED" app scripts` kosong. `npm run verify` exit 0 (`check-bundle: OK, 2 patterns checked (0 secret values set).`). `CRON_SECRET=TEST_SECRET_PLANTED npm run check:bundle` atas build bersih exit 0.
  - Script gagal tertutup: tanpa `.next/static` keluar 1 dengan pesan "Run npm run build first".
- **Decisions / deviations:** env proses menimpa `.env.local` (CI mengisi nilai lewat env). Hanya `.next/static/**` yang dipindai, sesuai 5.1.
- **Next:** T0.5

### 2026-11-27 01:16 · T0.5 · blocked
- **Changed:** `.github/workflows/ci.yml` (baru).
- **Evidence:**
  - Pin action dicek dari sumber, bukan ditebak: `api.github.com/repos/<repo>/releases/latest` (checkout v7.0.1, 2026-07-20; setup-node v7.1.0, 2026-10-08), `api.github.com/repos/<repo>/commits/<tag>` dan `git ls-remote` (tag ringan, SHA = commit): `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`, `actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0`. Grep `uses:` tanpa pola `@<40 hex> # v<versi>`: kosong.
  - Workflow: `on: push (main), pull_request, workflow_dispatch`; `permissions: contents: read`; `persist-credentials: false`; Node dari `.nvmrc` (`node-version-file`), `cache: npm`; langkah `npm ci`, `npm run verify`, `npm audit --audit-level=high`; `timeout-minutes: 15`. Tanpa `pull_request_target`, tanpa interpolasi `${{ }}` di `run:`, tanpa secret.
  - Simulasi lokal langkah CI: `npm ci` exit 0, `npm run verify` exit 0, `npm audit --audit-level=high` exit 0 (`found 0 vulnerabilities`). `prettier --check` (bagian dari verify) mem-parse YAML tanpa error.
- **Decisions / deviations:** none. Catatan: branch lokal saat ini `master` (belum ada commit); trigger push hanya `main`. Jika owner push ke `master`, jalankan lewat `workflow_dispatch` atau ganti nama branch ke `main`.
- **Blocked:** menunggu owner: buat repo privat + push. Run pertama hijau dan URL run belum ada.
- **Next:** T0.6

### 2026-11-27 01:30 · T0.6 · done
- **Changed:** `package.json` (devDependency `supabase` 3.4.0), `supabase/config.jsonc`, `supabase/.gitignore` (dibuat CLI), bagian 5.7 (`supabase/config.toml` menjadi `supabase/config.jsonc`).
- **Evidence:**
  - `docker info`: server 29.8.1 berjalan. `npx supabase --version`: 3.4.0. `npx supabase init`: `Finished supabase init.`
  - `npx supabase start` exit 0 (image postgres `17.12.0.002`, gotrue `v2.198.0`; satu retry `429 Too Many Requests` dari public.ecr.aws lalu berhasil).
  - `config.jsonc`: `auth.enable_signup: false`, `auth.email.enable_signup: false`, `auth.minimum_password_length: 8`, `auth.site_url: "http://localhost:3000"`, `project_id: "tensiku"`.
  - Perintah Verify rencana (U, K dari `npx supabase status -o env`, nilai tidak dicetak): `422 {"code":422,"error_code":"signup_disabled","msg":"Signups not allowed for this instance"}`.
  - Probe tambahan: user dibuat lewat admin API (`email_confirm: true`) bisa masuk dengan `grant_type=password` (200, access_token terbit), lalu dihapus (200). Jadi sign-up mati tanpa mematikan login email.
- **Decisions / deviations:**
  - CLI 3.4.0 membuat `supabase/config.jsonc`, bukan `config.toml`. Isi setting sama; bagian 5.7 diperbarui. Teks Files/Verify T0.6 tidak diubah (riwayat).
  - CLI memberi peringatan `auth.email.enable_signup is deprecated and will be removed in v4, use auth.email.enabled instead`. Kunci tetap dipasang sesuai Verify. Jangan ganti ke `auth.email.enabled: false`: komentar config menyatakan itu juga mematikan login email. Sign-up sudah ditolak oleh `auth.enable_signup: false`.
  - `project_id` diubah ke huruf kecil (`tensiku`) agar nama container Docker konsisten.
  - Pesan CLI tentang "experimental stack" tidak diikuti (bukan bagian rencana).
- **Next:** T0.7

### 2026-11-27 01:21 · T0.7 · done
- **Changed:** `supabase/migrations/20261126181929_0001_init.sql` (dibuat dengan `npx supabase migration new 0001_init < /dev/null`).
- **Evidence:**
  - `npm run db:reset` exit 0: `Applying migration 20261126181929_0001_init.sql...`, `Finished supabase db reset`.
  - `pg_tables` public: `ai_insights, app_users, login_attempts, profiles, push_subscriptions, readings, reminders`.
  - Check constraint per tabel (`pg_constraint contype='c'`): readings 8, profiles 6, reminders 3, app_users 2 (sesuai daftar 5.2; `username` juga `unique`, `push_subscriptions.endpoint` `unique`).
  - Index: `readings_profile_id_measured_at_idx`, `profiles_owner_id_idx`, `reminders_owner_id_idx`, `push_subscriptions_owner_id_idx`, `ai_insights_profile_id_created_at_idx`, `login_attempts_username_attempted_at_idx`.
  - Trigger: `set_updated_at` di app_users, profiles, readings, reminders; `profiles_set_weight_updated_at`; `app_users_create_default_profile`. Semua fungsi `set search_path = ''`.
  - Uji cepat dalam transaksi yang di-rollback: insert `app_users` (display_name "Budi") membuat profil `Budi/Budi`; ubah tinggi: `weight_updated_at` tetap null; ubah berat: `weight_updated_at` terisi. Test permanen di T0.9.
- **Decisions / deviations:**
  - `app_users.ai_consent_at timestamptz` ditambahkan sesuai D7 dan D16 (belum ada di PRD §8; R1 meminta sinkron PRD sebelum fase 7).
  - `must_change_password` default `true`, `is_active` default `true` (PRD §8: true saat dibuat admin).
  - `reminders.profile_id` `on delete set null` (asumsi: pengingat tetap ada saat profil dihapus, notifikasi hanya label seperti R29). PRD tidak menyebut perilaku ini; dicatat sebagai pertanyaan untuk owner.
  - `weight_updated_at` diatur penuh oleh trigger: diisi saat insert dengan berat, berubah hanya jika `weight_kg` berubah, nilai dari client diabaikan.
  - `login_attempts` hanya kolom `username`, `attempted_at` (D20 menghitung kegagalan).
  - `display_name` tanpa check sendiri; trigger profil default membuatnya efektif 1 sampai 30 karakter (batas `nickname`). Validasi zod admin di T8 perlu memakai batas 30.
  - Koreksi entri T0.6: jam yang benar sekitar 01:18, bukan 01:30.
- **Next:** T0.8

### 2026-11-27 01:22 · T0.8 · done
- **Changed:** `tests/db/helpers.ts`, `tests/db/harness.test.ts`, `vitest.config.ts` (project `db` memuat env dengan `loadEnv("test", root, "")` dari vite), `package.json` (dependency `@supabase/supabase-js` 2.119.2), `.env.local` (tidak di-commit).
- **Evidence:**
  - `.env.local` dibuat dari `.env.example` + `npx supabase status -o env` lewat script Node yang menulis langsung ke file; output hanya nama: `NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, USERNAME_EMAIL_DOMAIN`. `USERNAME_EMAIL_DOMAIN=tensiku.invalid` (R25, lokal). `git check-ignore .env.local`: diabaikan.
  - RED: `npm run test:db` sebelum helper ada: `Cannot find module './helpers'`, `Test Files 1 failed`.
  - GREEN: `npm run test:db` exit 0, `Tests 1 passed (1)`: 2 user dibuat (admin API + insert `app_users`), masing-masing login lewat client publishable (`getUser().id` cocok), lalu dihapus; `app_users` untuk kedua id kosong.
  - Bukti assertion pembersihan bekerja: `deleteTestUser(a)` dilewati sementara, test gagal `expected [ Array(1) ] to deeply equal []`; dikembalikan, user sisa dihapus, test lolos lagi. `auth.users` dan `app_users` 0 baris setelahnya.
  - `npm run verify` exit 0 (`check-bundle: OK, 3 patterns checked (1 secret values set).`).
- **Decisions / deviations:** helper keempat `deleteTestUser(user)` ditambahkan karena Verify meminta pembersihan; hapus `auth.users` men-cascade ke `app_users` dan turunannya. `createTestUser` menambah sufiks acak 6 hex ke username supaya run ulang tidak bentrok.
- **Next:** T0.9

### 2026-11-27 01:28 · T0.9 · done
- **Changed:** `supabase/migrations/20261126181929_0001_init.sql` (bagian RLS ditambahkan; belum pernah di-push ke remote), `tests/db/rls.test.ts`, `tests/db/constraints.test.ts`, `tests/db/triggers.test.ts`.
- **Evidence:**
  - Kondisi awal (`information_schema.role_table_grants`): `anon` dan `authenticated` punya DELETE, INSERT, SELECT, UPDATE, TRUNCATE di semua tabel public; `relrowsecurity` false di 7 tabel. Jadi RLS + column grant adalah satu-satunya pembatas.
  - RED: `npx vitest run --project db tests/db/rls.test.ts` sebelum RLS: `PGRST116 ... The result contains 3 rows` (A melihat profil semua user).
  - GREEN: `npm run db:reset` exit 0, `npm run test:db` exit 0: `Test Files 4 passed (4)`, `Tests 75 passed (75)`.
    - rls (35): B tidak bisa select/update/delete/insert baris A di profiles, readings, reminders, push_subscriptions, ai_insights; reminder B ke profil A ditolak; A tidak bisa memindah reading ke profil B; app_users: B tidak bisa baca/ubah A, user bisa ubah `display_name`, `timezone`, `ai_consent_at`, tetapi `role`, `is_active`, `must_change_password`, `username` ditolak `42501`; insert/delete app_users ditolak; admin membaca semua app_users tetapi 0 baris profiles/readings/ai_insights A; login_attempts 0 baris untuk anon dan authenticated, insert ditolak; anon `rpc('is_admin')` ditolak `42501`; `is_admin()` true hanya untuk admin aktif.
    - constraints (34): batas reading (49/50, 299/300, DIA 29/30, 200/201, PULSE 29/30, 200/201, SYS = DIA, +6 menit, catatan 501), profil (nama 0/101, panggilan 31, lahir 1899-12-31 dan masa depan, tinggi 49,9/250,1, berat 1,9/300,1, jenis kelamin), username (huruf besar, 2, 21 karakter, tanda minus), role, pengingat (24:00, 7:00, label 0/41, hari kosong, hari 7); nilai batas yang sah diterima.
    - triggers (3): profil default `full_name = nickname = display_name`; `weight_updated_at` tidak berubah saat tinggi atau panggilan diubah (nilai dari client diabaikan), berubah saat berat berubah; `updated_at` profiles dan app_users naik saat update.
  - Uji mutasi: `grant update on public.app_users to authenticated; alter table public.readings disable row level security;` langsung di DB, rls.test gagal `9 failed | 26 passed` (5 test readings, 4 test kolom app_users). `npm run db:reset` memulihkan, 75 lolos lagi.
  - `npx supabase db lint --level warning`: `No schema errors found`. `npm run verify` exit 0.
- **Decisions / deviations:**
  - `revoke execute on function public.is_admin() from public, anon` (bukan hanya `anon`): fungsi bisa dieksekusi PUBLIC secara default dan anon mewarisinya. Lalu `grant execute ... to authenticated`.
  - `ai_insights`: ada policy insert `exists profil milik uid` (sesuai keterangan di sel 5.1), tanpa update/delete. Akibatnya user bisa menyisipkan baris AI palsu untuk profilnya sendiri lewat REST; dampak hanya ke data sendiri dan ikut terhitung batas 5/hari.
  - Policy `reminders` update juga memeriksa `profile_id` milik uid (sama dengan insert).
  - Test memakai `insert([...], { defaultToNull: false })` untuk bulk insert: tanpa opsi ini PostgREST mengirim `null` untuk kolom yang tidak ada di semua baris, sehingga default kolom tidak terpakai (`23502`). Catatan untuk kode `lib/data` nanti.
  - Review `postgres-pro` dan `ponytail:ponytail-review` atas migrasi menunggu exit gate fase 0.
- **Next:** T0.10

### 2026-11-27 01:29 · T0.10 · done
- **Changed:** `lib/supabase/server.ts`, `lib/supabase/admin.ts`, `lib/database.types.ts` (generate), `package.json` (`@supabase/ssr` 0.12.7, `server-only` 0.0.1).
- **Evidence:**
  - `server.ts`: `createServerClient<Database>` dengan `await cookies()`, `getAll`/`setAll`; setiap cookie ditimpa `httpOnly: true, secure: true, sameSite: "lax"`. Tanpa `getSession()`.
  - `admin.ts`: baris pertama `import "server-only";`, `createClient<Database>(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } })`.
  - `npm run db:types` exit 0: `lib/database.types.ts` 294 baris, berisi 7 tabel dan fungsi `is_admin`; peringatan CLI ke stderr, tidak masuk file.
  - `npm run typecheck` exit 0, `npm run lint` exit 0.
  - Uji pecah: `app/leak.tsx` (`'use client'`, impor `@/lib/supabase/admin`) dipakai sementara di `app/page.tsx`. `npm run build` exit 1: `You're importing a module that depends on "server-only"`, jejak impor `./lib/supabase/admin.ts [Client Component Browser]` dari `./app/leak.tsx`. Dikembalikan: file dihapus, `app/page.tsx` dipulihkan, grep `leak` kosong. `npm run verify` exit 0 dan `npm run test:db` 75 lolos.
- **Decisions / deviations:**
  - `autoRefreshToken: false` ditambahkan di admin client (tanpa sesi, tidak ada token untuk di-refresh).
  - `setAll` di `@supabase/ssr` 0.12.7 juga menerima argumen kedua `headers` (cache header agar respons yang menulis cookie sesi tidak di-cache CDN). `cookies()` tidak bisa menulis header respons, jadi `server.ts` mengabaikannya. Catatan untuk T1.4: `proxy.ts` wajib menerapkan header itu ke respons.
  - Risiko untuk T1.3/T1.4: `secure: true` di `http://localhost`. Chromium menerima cookie Secure di localhost; perlu dicek apakah WebKit (project `webkit-iphone`) juga menerimanya saat E2E login.
  - Koreksi entri T0.9: jam yang benar 01:27.
- **Next:** T0.11

### 2026-11-27 01:31 · T0.11 · done
- **Changed:** `next.config.ts` (`headers()`), `e2e/headers.spec.ts`, `public/sw.js` (placeholder satu baris komentar).
- **Evidence:**
  - Skill: `modern-web-guidance` `search "security response headers"`, `retrieve "security"`: HSTS mulai dengan max-age pendek (300) lalu dinaikkan, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), microphone=()`, `frame-ancestors 'none'` bersama `X-Frame-Options: DENY`, COOP `same-origin-allow-popups`. Cocok dengan nilai rencana.
  - `npx playwright install chromium webkit` exit 0; `--dry-run`: chromium-1255, webkit-2388 terpasang.
  - `npm run build` lalu `npx playwright test e2e/headers.spec.ts`: `8 passed` (chromium-mobile + webkit-iphone): 6 header di `/`, `/sw.js`, `/tidak-ada` (404); `/sw.js` `content-type: application/javascript; charset=utf-8` dan `cache-control: no-cache, no-store, must-revalidate`.
  - Uji pecah: baris `X-Frame-Options` dihapus sementara, build, test `6 failed | 2 passed`; dipulihkan, build, `8 passed`.
  - `npm run verify` exit 0; `npm run test:db` 75 lolos.
- **Decisions / deviations:**
  - `public/sw.js` placeholder dibuat sekarang (bukan di fase 6): tanpa file, Next membalas 404 dan menimpa `Cache-Control` menjadi `private, no-cache, no-store, max-age=0, must-revalidate`, sehingga Verify tidak bisa lolos. Belum ada kode yang mendaftarkan service worker.
  - `/sw.js` juga diberi `Content-Security-Policy: default-src 'self'; script-src 'self'` sesuai panduan PWA Next.js (Refs task). CSP halaman tetap di `proxy.ts` (T1.4).
  - `poweredByHeader: false` tidak ditambahkan (tidak diminta rencana); kandidat T9.2.
- **Next:** T0.12

### 2026-11-27 01:37 · T0.12 · started
- **Changed:** `DESIGN.md` (baru, status DRAFT).
- **Evidence:**
  - Skill dimuat: `antislop`, `antislop-ui`, `antislop-human`, `dataviz`, `ui-ux-pro-max` (opsional; tidak dipakai untuk memilih nilai, arah diambil dari PRD §6).
  - Isi sesuai Verify: baris `Dial: ENERGY 1 / RHYTHM 1 / MOTION 1` (grep 1 baris), identity motif `120/80` + `64 bpm` tabular, Plus Jakarta Sans + alasan PRD, token terang dan gelap (netral hangat `bg`/`surface`, teal tua `primary`, 4 kategori + teks di atasnya, `border-strong`, `focus`, `error`), skala tipe dasar 17px, spasi 4px, radius, aturan ikon Phosphor (12 nama ikon dicek ada di `@phosphor-icons/react@2.1.10` lewat `npm pack --dry-run`).
  - `contrast-check.py` dijalankan untuk 56 pasangan (28 per tema: 14 teks, 14 non-teks); output ditempel di DESIGN.md bagian 12. 0 gagal di batas yang berlaku (teks 4.5:1, non-teks 3:1). Tiga baris `normal text: FAIL` milik `border-strong` yang tidak membawa teks dan PASS di 3:1; dijelaskan di DESIGN.md.
  - `node validate_palette.js` (dataviz) atas 4 warna kategori: kontras vs surface PASS, tetapi separasi CVD Normal-tinggi vs Derajat 1 rendah (deutan ΔE 3,3 terang, 5,9 gelap) dan normal-vision terdekat 12,3 / 10,9 (< 15). Derajat 2 digeser ke crimson (`#9F1239` terang, `#F27CA0` gelap) dari draft awal (normal-vision 8,3 / 7,5). Sisa batas dicatat di DESIGN.md bagian 5 dengan mitigasi label teks wajib dan penanda kedua di grafik (T4.3).
  - antislop (R-37, R-29, R-25): arah dari PRD, palet 2 inti + semantik, kontras terukur. Delivery Gate penuh berlaku saat UI dibangun (T0.13 ke atas); T0.12 tidak menghasilkan UI.
  - `npm run verify` exit 0 (Prettier memformat DESIGN.md), `npm run test:db` 75 lolos, `e2e/headers.spec.ts` 8 lolos. Tanpa em dash (grep `—` = 0).
- **Decisions / deviations:** warna garis grafik SYS/DIA/PULSE dan garis acuan sengaja belum ditetapkan; ditetapkan di T4.3 dengan `dataviz`, lalu DESIGN.md diajukan ulang. Warna `error` ditambahkan (pesan form PRD §6), di luar daftar Verify.
- **Blocked:** menunggu persetujuan owner atas DESIGN.md (3 pertanyaan di bagian 13). T0.13 dan T0.14 tidak dimulai. T0.15 menunggu owner membuat akun dan project Supabase, Vercel, GitHub.
- **Next:** owner meninjau DESIGN.md; setelah disetujui, catat tanggal di log lalu T0.13.

### 2026-11-27 09:03 · T0.12 · done
- **Changed:** `DESIGN.md` (centang persetujuan + tanggal), rencana (T0.12 `[x]`).
- **Evidence:** owner menyetujui 3 poin DESIGN.md bagian 13 (palet kategori, batas buta warna dengan label teks wajib + penanda kedua di T4.3, pemetaan ikon) pada 2026-11-27.
- **Decisions / deviations:** none. Pertanyaan agent soal `reminders.profile_id on delete set null` dan Cache Components dimatikan belum dijawab owner.
- **Next:** T0.13

### 2026-11-27 09:25 · Plan · deviation
- **Changed:** tidak ada file; pencatatan keputusan owner.
- **Evidence:** jawaban owner diterima.
- **Decisions / deviations:** `reminders.profile_id` tetap `on delete set null` (disetujui). Cache Components tetap mati karena CSP nonce membuat render dinamis (disetujui).
- **Next:** T0.13

### 2026-11-27 09:26 · T0.13 · done
- **Changed:** `app/globals.css` (token `@theme inline` + variabel terang/`.dark`, skala tipe, base layer), `app/layout.tsx` (Plus Jakarta Sans 400/600/700, `lang="id"`, meta `text-scale`, ThemeProvider dengan nonce dari header `x-nonce`), `components/shell/theme-provider.tsx`, `package.json` (`next-themes` 0.4.6). Halaman uji `app/uji-tnum` dibuat lalu dihapus.
- **Evidence:**
  - Skill dimuat: `modern-web-guidance` (search "dark mode toggle"; D24 tetap kelas `.dark` karena target Safari 16.4), `antislop-ui`, `antislop-human`. antislop active: during (global preference).
  - Uji tnum, Chromium 360px, `next start`: lebar `0123456789` = 288px, `1111111111` = 288px (sama); dengan `proportional-nums` `1111111111` = 193,45px. Font punya `tnum` nyata. Screenshot: `docs/evidence/t0-13-tabular-nums.png`.
  - Computed: body `17px`, `html lang="id"`, meta `text-scale=scale`, font `Plus Jakarta Sans`, bg `rgb(246, 243, 238)` terang dan `rgb(23, 21, 19)` saat `prefers-color-scheme: dark` (kelas `dark` terpasang). Grep `html {` di globals.css = 0.
  - `rm -rf .next` membuat `LayoutProps` hilang sampai `npx next typegen` dijalankan; `npm run verify` exit 0 sesudahnya. `npm run test:db` 75 lolos.
  - Delivery Gate antislop:
    - Blok 1: R-02 PASS (grep em dash 0). R-03 N/A (belum ada halaman). R-17/R-18/R-36/R-38 PASS (tanpa angka, testimoni, klaim). R-23 PASS (tanpa aset). R-24/R-26/R-27/R-28 N/A (belum ada nav, kontrol, data, FAQ). R-25 PASS (nilai dari DESIGN.md bagian 12, tidak diubah). R-32 PASS (`:focus-visible` outline 3px `--focus`, tanpa `outline: none`). R-33 PASS. R-34 PASS sebagian: kedua set variabel ada; verifikasi komponen per tema di task UI berikut. R-35 PASS (build, cek computed light dan dark; tidak ada kontrol untuk diklik). R-37 PASS (DESIGN.md disetujui). R-39 PASS (cursor pointer/not-allowed di base layer, transisi hanya di `prefers-reduced-motion: no-preference`; label, alt N/A). R-40 N/A.
    - Blok 2: R-01, R-04, R-06, R-07, R-08, R-09, R-10, R-12, R-13, R-14, R-19, R-22 PASS (tanpa gradient, glow, glass, pola, badge; Plus Jakarta Sans beralasan PRD).
    - Blok 3: dial ENERGY 1/RHYTHM 1/MOTION 1 dan Design Read dari DESIGN.md PASS. Focal point, aksen, identity motif N/A sampai ada halaman.
    - Blok 4: C-1 sampai C-5 N/A atau PASS (tanpa konten). R-11, R-29, R-30, R-31 PASS: token dari DESIGN.md.
- **Decisions / deviations:** nonce dibaca dari header `x-nonce` (belum ada sampai `proxy.ts` T1.4), membuat layout dinamis (sesuai keputusan Cache Components). Token DESIGN.md dibuat tanpa tema kartu gelap bergaris `divider` (itu aturan komponen, dikerjakan saat kartu dibuat).
- **Next:** T0.14

### 2026-11-27 09:27 · T0.14 · done
- **Changed:** `components.json` (`iconLibrary: phosphor`, style `radix-nova`), `components/ui/{dropdown-menu,popover,switch,sonner}.tsx`, `lib/utils.ts`, `app/globals.css` (alias token shadcn ke token DESIGN.md), `package.json`: `radix-ui` 1.8.1, `class-variance-authority` 0.7.1, `clsx` 2.1.1, `tailwind-merge` 3.7.1, `sonner` 2.0.8, `@phosphor-icons/react` 2.1.10 (semua versi persis bagian 3).
- **Evidence:**
  - `npx shadcn@4.23.1 init` interaktif (menu preset); dijalankan dengan `-t next -b radix -p nova -y`. Ia memasang `lucide-react`, `tw-animate-css`, paket `cn` dan `shadcn`, menimpa `globals.css` dan `layout.tsx` (Geist), dan membuat `components/ui/button.tsx`. Semua dikembalikan: globals dan layout dipulihkan dari salinan, `button.tsx` dihapus (di luar daftar Files), paket dihapus.
  - `npx shadcn@4.23.1 add dropdown-menu popover switch sonner` memasang kembali `cn` (impor `from "cn"` di registry). Impor diganti ke `@/lib/utils`, `lib/utils.ts` ditulis ulang dengan `clsx` + `tailwind-merge`, paket `cn` dihapus.
  - Ikon di komponen sudah Phosphor (`CheckIcon`, `CaretRightIcon`, `CheckCircleIcon`, dst.) dengan `weight="bold"`; spinner `motion-safe:animate-spin`.
  - `npm ls lucide-react tw-animate-css cn shadcn framer-motion motion`: `(empty)`. `npm run verify` exit 0.
- **Decisions / deviations:**
  - Kelas `animate-in`/`animate-out`/`fade-*` dari komponen shadcn tidak berefek tanpa `tw-animate-css`; sengaja dibiarkan karena MOTION 1 (tanpa animasi masuk).
  - `npm run build` memakai typegen: setelah `rm -rf .next`, jalankan `npx next typegen` sebelum `typecheck`.
  - Toaster belum dipasang di layout (Phase 1, saat ada toast pertama).
  - T0.15 dan T0.5 menunggu owner.
- **Next:** T0.15 (owner)

### 2026-11-27 10:49 · T0.5 · deviation
- **Changed:** rencana: D29 baru; bagian 1 (baris Fase 0), 4 (owasp-security), 5.1 (supply chain, dependency hygiene, catatan `check-bundle`), 5.2 (baris GitHub Actions dihapus), 6 (baris GitHub), T0.5 (ditulis ulang), Goal dan exit gate Fase 0, R31. File `.github/workflows/ci.yml` dihapus. PRD tidak diubah: PRD tidak menyebut CI.
- **Evidence:** run CI `45927003838` dan `45928056158` berakhir `startup_failure` (0 detik). Penyebab: billing akun GitHub bermasalah (keterangan owner). `npm audit --audit-level=high`: `found 0 vulnerabilities`, exit 0. `npm run verify` exit 0 (lihat entri T0.13 dan T0.14).
- **Decisions / deviations:** owner memutuskan tanpa GitHub Actions. Gerbang kualitas pindah ke lokal: `npm run verify` dan `npm audit --audit-level=high` sebelum commit terakhir tiap fase; Vercel build saat T0.15 jadi pemeriksa kedua. Konsekuensi: tidak ada pemblokir otomatis, jadi disiplin owner dan agent yang menjaga. Entri log T0.5 sebelumnya (blocked) tetap sebagai riwayat.
- **Next:** T0.15 (owner membuat project Supabase dan Vercel)

### 2026-11-27 12:15 · T0.15 · started
- **Changed:** rencana (T0.15 `[~]`). Tidak ada file kode.
- **Evidence:** screenshot dari HP owner (tidak disimpan di repo):
  - Vercel production deployment `Ready`, commit `89543bc`, domain `tensiku-two.vercel.app`, halaman membalas dan menampilkan "Tensiku".
  - Vercel Settings > Build and Deployment: Node.js Version `26.x`.
  - Vercel Settings > Functions: Function Region `sin1` tersimpan setelah `iad1` dicabut (Hobby maksimal 1 region), lalu redeploy.
  - Project Supabase dan Vercel sudah dibuat owner dan terhubung ke repo GitHub. Opsi Supabase: Data API, auto-grant, dan auto-RLS semua ON.
- **Decisions / deviations:** none. URL produksi publik (tanpa Vercel Authentication); aman selama app kosong, Deployment Protection atau login wajib sebelum data kesehatan masuk (Fase 1).
- **Blocked:** `supabase login`, `link`, `db push`, `.env.local`, env Vercel, tes sign-up remote, Security Advisor menunggu owner di laptop.
- **Next:** daftar nama env Vercel dari owner; lalu `link` dan `db push`.

### 2026-11-27 12:30 · T0.15 · deviation
- **Changed:** rencana (log saja). Env Vercel diubah oleh owner di dashboard.
- **Evidence:** screenshot daftar env Vercel (nilai tersamar). Integrasi Supabase membuat variabel Production: `POSTGRES_*` (8), `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, selain `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`. Owner menghapus 12 variabel yang tidak dipakai (password DB, JWT secret, service role key, key anon lama). Preview tidak punya env (R32).
- **Decisions / deviations:** nama env Vercel dari integrasi sama dengan bagian 6 untuk 3 variabel yang dipakai; sisanya tidak dipakai. Jika integrasi menambahkan ulang variabel yang dihapus, hapus lagi atau biarkan; tidak ada kode yang membacanya.
- **Next:** owner di laptop: `supabase login`, `link`, `db push`, `.env.local`.
### 2026-11-27 12:45 · Phase 0 exit gate · gate
- **Changed:** `supabase/migrations/20261126181929_0001_init.sql` (3 komentar pemisah dekoratif `-- Tables ---`, `-- Indexes ---`, `-- Triggers ---` dihapus; tanpa perubahan SQL; migrasi belum di-push), rencana (log ini, centang exit gate Review).
- **Evidence:**
  - `postgres-pro` atas migrasi dan `supabase/config.jsonc`: RLS aktif di 7 tabel; setiap policy cocok dengan tabel Access control 5.1 dan memakai `(select auth.uid())`; `is_admin()` `security definer`, `set search_path = ''`, execute dicabut dari `public, anon`; column grant D7 ada; check constraint sesuai 5.2; 6 index sesuai T0.7; trigger `updated_at`, `weight_updated_at`, profil default ada; `reminders.profile_id on delete set null` sesuai persetujuan owner. Remote dengan Data API, auto-grant, auto-RLS ON: tidak ada yang bertabrakan (`enable row level security` idempoten; grant default ke anon/authenticated sama dengan lokal dan dibatasi RLS + revoke eksplisit). `config.jsonc`: `enable_signup` false di auth dan email, password min 8. 0 temuan wajib.
  - `ponytail:ponytail-review` atas seluruh tree fase 0: 0 temuan wajib diperbaiki; 3 temuan dicatat (lihat Decisions).
  - `antislop-code` atas komentar: 1 temuan (separator dekoratif di migrasi), diperbaiki. Komentar lain menjelaskan alasan.
  - `npm run db:reset` exit 0; `npx supabase db lint --level warning`: `No schema errors found`; `npm run test:db` (PowerShell) `Test Files 4 passed (4)`, `Tests 75 passed (75)`; `npm run verify` exit 0 (`check-bundle: OK`); `npm audit --audit-level=high`: `found 0 vulnerabilities`.
- **Decisions / deviations:**
  - Dicatat, perlu owner: (1) `app_users.display_name` tanpa check panjang; nilai > 30 karakter membuat trigger profil default gagal (`nickname` maks 30) sehingga pembuatan user gagal, dan user bisa mengubahnya lewat REST ke string kosong atau sangat panjang. (2) `app_users.timezone` bisa diubah user ke string bebas; zona tidak valid bisa membuat kueri cron fase 6 (`at time zone`) error untuk semua user. Usul: check panjang `display_name` 1..30 dan validasi zona (trigger cek `pg_timezone_names`), lewat migrasi baru setelah owner setuju.
  - Dicatat: (3) `reminders.profile_id` tanpa index; Performance Advisor bisa menandai `unindexed_foreign_keys` (INFO). Dampak kecil pada skala ini.
  - Catatan lingkungan: `npm run test:db` dari Git Bash gagal `Vitest failed to find the runner` (huruf drive `/d/` vs `d:\` memuat vitest dua kali); dari PowerShell lolos. Jalankan test dari PowerShell.
- **Next:** owner commit; T0.15 (`link`, `db push`) lalu sisa exit gate.

### 2026-11-27 13:12 · T0.9 · deviation
- **Changed:** `supabase/migrations/20261126181929_0001_init.sql` (diedit di tempat; belum di-push ke remote, boleh menurut T0.9), `tests/db/constraints.test.ts`.
- **Evidence:** owner menyetujui 3 temuan review exit gate. Migrasi sekarang punya: check `char_length(display_name) between 1 and 30`; fungsi `public.is_valid_timezone(tz)` (stable, `search_path=''`) dipakai check pada `app_users.timezone`; index `reminders_profile_id_idx`. 4 test baru di `describe("app_users")` (nama kosong, 31 karakter, zona `Mars/Olympus` ditolak dengan kode 23514; 30 karakter + `Asia/Makassar` diterima). `npm run db:reset` exit 0; `npm run test:db` (PowerShell) 79 dari 79 lolos (sebelumnya 75); `npm run verify` exit 0.
- **Decisions / deviations:** check zona waktu memakai fungsi karena CHECK tidak boleh berisi subquery ke `pg_timezone_names`. Fungsi tetap bisa dipanggil lewat Data API; tidak sensitif.
- **Next:** T0.15 (owner di laptop: `supabase login`, `link`, `db push`).

### 2026-11-27 13:40 · Plan · deviation
- **Changed:** rebranding Tensiku menjadi TensiKami. File diganti nama: `.claude/docs/devplan/devplan-tensiku.md` menjadi `devplan-tensikami.md`, `.claude/docs/prd/prd-tensiku.md` menjadi `prd-tensikami.md`. Teks diganti di rencana (bagian 0 sampai 10), PRD, `referensi-konsensus-perhi-2021.md`, `DESIGN.md`, `app/layout.tsx` (title), `app/page.tsx` (h1), `package.json` dan `package-lock.json` (`name: tensikami`), `supabase/config.jsonc` (`project_id: tensikami`), `.env.local` (`USERNAME_EMAIL_DOMAIN`, tidak di-commit). Turunan huruf kecil ikut berubah: `tensikami-prod`, `tensikami-staging`, `tensikami.invalid`, job cron `tensikami-reminders`.
- **Evidence:** `npx supabase stop` (project lama `tensiku`), `npx supabase start` (container `supabase_db_tensikami`), `npm run db:reset` exit 0, `npm run test:db` 79 dari 79 lolos, `npm run verify` exit 0. Grep: `Tensiku` hanya tersisa di entri log lama (riwayat, tidak diedit) dan baris arsip opsi nama di PRD §1.
- **Decisions / deviations:** owner memilih nama TensiKami (2026-11-27) karena nama `tensiku` di Vercel sudah terpakai. PRD §14 "Nama final aplikasi" dan R5 ditandai selesai. Entri log sebelum entri ini tetap memakai nama lama dan path lama. Nama repo GitHub `Tensiku`, folder lokal, project Vercel, dan project Supabase remote di luar repo; diganti owner jika diinginkan.
- **Next:** T0.15 (owner di laptop) atau Fase 1 jika owner menyetujui deviasi.

### 2026-11-27 14:05 · Plan · deviation
- **Changed:** domain produksi Vercel diganti owner menjadi `tensikami.vercel.app`. Domain lama `tensiku-two.vercel.app` pada entri sebelumnya tidak berlaku lagi.
- **Evidence:** owner mengonfirmasi Supabase Site URL dan Redirect URLs sudah memakai domain baru, dan halaman menampilkan "TensiKami". Tidak diverifikasi dari sandbox.
- **Next:** T0.15 (owner di laptop) atau Fase 1 jika owner menyetujui deviasi.

### 2026-11-27 20:20 · T0.15 · partial
- **Changed:** `npx supabase db push --remote` sukses (owner). `.env.local` terisi owner (nilai tidak dibaca). Baris PostgreSQL bagian 3 diisi 17.12. Screenshot `docs/evidence/t0-15-security-advisor.png`.
- **Evidence:** sign-up remote `POST /auth/v1/signup` mengembalikan status 422, tidak ada akun terbuat. Security Advisor: 0 errors, 3 warnings, 1 suggestion. `select version()`: PostgreSQL 17.12 on aarch64-unknown-linux-gnu, gcc 15.2.0.
- **Decisions / deviations:** CLI 3.4.0 menjalankan `db push` ke stack lokal secara default; remote memakai `--remote`. 3 warning Security Advisor diterima (tidak diubah): `public.is_admin()` bisa dieksekusi pengguna masuk (sengaja: dipakai policy RLS, hanya mengembalikan boolean untuk pemanggil sendiri); `public.rls_auto_enable()` bisa dieksekusi anon dan pengguna masuk (fungsi event trigger bawaan opsi "Enable RLS on new tables automatically", bukan dari migrasi kita, tidak bisa dipanggil lewat RPC karena bertipe `event_trigger`). Production tetap publik (disengaja, dikunci sebelum ada data kesehatan nyata). Peringatan CLI `auth.email.enable_signup is deprecated` belum ditangani.
- **Evidence (lanjutan):** owner mengaktifkan Vercel Authentication (Standard Protection). URL preview `tensiku-1blcgmckq-syakirarifs-projects.vercel.app` di incognito menampilkan halaman login Vercel; `tensikami.vercel.app` di incognito menampilkan "TensiKami" (publik). `README.md` bagian Setup lokal dan Setup remote ditulis. Environment Production, Preview, Development ada di Vercel; Preview dan Development tanpa variabel (R32).
- **Next:** centang T0.15 dan exit gate fase 0 setelah owner menyetujui commit; lalu Fase 1.

### 2026-11-27 20:50 · T0.15 · done
- **Changed:** `supabase/config.jsonc`: hapus `auth.email.enable_signup` (deprecated; duplikat `auth.enable_signup = false` yang tetap ada, `auth.email.enabled` tetap true). `tests/db/helpers.ts`: pengaman, tes menolak jalan jika `NEXT_PUBLIC_SUPABASE_URL` bukan `127.0.0.1` atau `localhost`. `.env.test.local` (gitignored) berisi nilai stack lokal; Vitest memuatnya di atas `.env.local`. `.prettierignore`: `supabase/.temp`. `README.md` Setup lokal diberi catatan. Encoding entri log 20:20 diperbaiki (karakter `·`).
- **Evidence:** `npx supabase stop` lalu `start` tanpa warning; sign-up lokal `POST /auth/v1/signup` status 422; `npm run db:reset` ok; `npm run test:db` 79 dari 79 (PowerShell); `npm run verify` exit 0; `npm audit --audit-level=high` 0 vulnerabilities. Exit gate Fase 0 semua dicentang.
- **Decisions / deviations:** setelah `.env.local` diisi nilai remote, `test:db` sempat mengarah ke project remote (gagal `Invalid path specified in request URL`; tidak terlihat ada user terbuat, tidak dicek di dashboard). Pengaman di atas mencegah ulangan. `supabase link` menulis `supabase/.temp/rest-version` = `v17.1` (image Docker tidak ada), sehingga `supabase start` gagal; file cache itu dihapus. Jika `link` dijalankan lagi, hapus file itu lagi. Preview Vercel dilindungi login (tidak dites 200 dari luar).
- **Next:** Fase 1, menunggu persetujuan owner.

### 2026-11-27 21:15 · Hardening · audit fixes
- **Changed:** `lib/supabase/server.ts`: cookie `secure` hanya di production (WebKit membuang cookie Secure di `http://localhost`, perlu untuk e2e `webkit-iphone` Fase 1). Baru `lib/env.ts` (`requireEnv`), dipakai `server.ts` dan `admin.ts` sehingga env kosong memberi error bernama. `.env.development.local` (gitignored, nilai stack lokal) membuat `npm run dev` tidak menyentuh database remote; `.env.local` tetap berisi nilai remote. `tests/db/helpers.ts`: pengaman memakai `new URL(url).hostname`. README diperbarui.
- **Evidence:** `npm run verify` exit 0 (termasuk `check:bundle`); `npm run test:db` (PowerShell) 79 dari 79 lolos.
- **Decisions / deviations:** dari ponytail-audit; pembuktian cookie WebKit menunggu e2e login di T1.
- **Next:** Fase 1, menunggu persetujuan owner.

### 2026-11-27 21:40 · Hardening · deviation
- **Changed:** `lib/supabase/server.ts`: cookie `secure` kini `process.env.VERCEL === "1"`, bukan `NODE_ENV === "production"`. Playwright memakai `npm run start` (NODE_ENV production), jadi aturan lama tetap mengirim Secure di `http://localhost` dan WebKit membuang cookie. Temuan ponytail-review atas commit 08c7d79.
- **Evidence:** `npm run verify` exit 0.
- **Decisions / deviations:** Vercel mengisi `VERCEL=1` di build dan runtime, jadi produksi dan preview tetap Secure. Menjalankan `next start` lokal di belakang HTTPS tidak otomatis Secure. Pembuktian cookie WebKit menunggu e2e login di T1.
- **Next:** Fase 1, menunggu persetujuan owner.

### 2026-11-27 22:00 · Env · deviation
- **Changed:** owner memindahkan kunci production ke `.env.prod`, membuat `.env.local` baru untuk stack lokal, dan menghapus `.env.development.local` serta `.env.test.local`. `scripts/check-bundle.mjs` mencari nilai secret dari `.env.local` dan `.env.prod`. README Setup lokal diperbarui.
- **Evidence:** `npm run verify` exit 0, `check-bundle` 5 pola (3 nilai secret); `npm run test:db` (PowerShell) 79 dari 79 lolos; `.env.local` mengarah ke `127.0.0.1`.
- **Decisions / deviations:** menggantikan susunan env pada entri 20:50 dan 21:15.
- **Next:** Fase 1, menunggu persetujuan owner.

### 2026-11-27 22:30 · Phase 1 · started
- **Changed:** owner memberi perintah mulai Fase 1 (persetujuan entry gate). Dependency dari bagian 3 dipasang: `zod` 4.6.7, `react-hook-form` 7.92.0, `@hookform/resolvers` 7.0.9, `@axe-core/playwright` 4.14.1 (dev). Tidak ada library di luar bagian 3.
- **Evidence:** `npm install --save-exact` 0 vulnerabilities.
- **Next:** T1.1

### 2026-11-27 23:55 · T1.1 sampai T1.7 · done
- **Changed:**
  - T1.1: `lib/auth.ts` (`normalizeUsername`, `USERNAME_PATTERN`, `toSyntheticEmail`, `safeNext` lewat parser `URL`), `lib/schemas.ts` (`loginSchema`), `lib/auth.test.ts`. Shortcut `passWithNoTests` di `vitest.config.ts` dihapus.
  - T1.2: `lib/data/auth.ts` (`signInWithThrottle`: catat percobaan dulu, lalu hitung, sehingga request paralel tidak bisa semua lolos di bawah batas; sukses menghapus catatan username itu; akun `is_active=false` di-`signOut`), `lib/actions/auth.ts`, `tests/db/auth.test.ts` (7 test).
  - T1.3: `app/(auth)/login/page.tsx`, `components/auth/login-form.tsx` (react-hook-form + `zodResolver`, tombol "Tampilkan" dengan `aria-pressed`, `method="post"` supaya submit sebelum hidrasi tidak menaruh password di URL).
  - T1.4: `proxy.ts` (refresh sesi dengan `getClaims`, guard, CSP nonce per request sesuai D25, `'unsafe-eval'` hanya di development). `lib/supabase/server.ts` mengekspor `sessionCookieOptions` lewat opsi `cookieOptions` dari `@supabase/ssr`; proxy memakai nilai yang sama.
  - T1.5: `app/(app)/layout.tsx`, `components/shell/app-shell.tsx` (skip link "Langsung ke isi", header wordmark), `components/shell/bottom-nav.tsx` (Beranda, Akun; side rail di lebar 1024px ke atas), `app/layout.tsx` (`viewportFit: "cover"` untuk safe area).
  - T1.6: `app/(app)/page.tsx`, `app/(app)/loading.tsx`, `app/(app)/error.tsx` (`retry()` Next 16.4), `lib/data/profiles.ts`. `app/page.tsx` dihapus.
  - T1.7: `app/(app)/akun/page.tsx`, `components/shell/theme-toggle.tsx`, `app/keluar/route.ts` (403 jika `Origin` bukan host sendiri, `signOut({ scope: "local" })`, `Clear-Site-Data`, 303).
  - Bersama: `app/globals.css` (`.card`, `.input`, `.btn-primary`, `.btn-secondary`, state nonaktif putus-putus; `cursor: pointer` untuk label yang membungkus radio atau checkbox). E2E: `e2e/helpers.ts`, `login.spec.ts`, `akun.spec.ts`, `a11y.spec.ts`, tambahan di `headers.spec.ts`.
- **Evidence:**
  - Skill dimuat: `superpowers:test-driven-development`, `owasp-security`, `react-expert`, `modern-web-guidance` (`autofill-sign-in-form`, `forms`, `dark-mode-toggle`), `antislop-ui`, `antislop-human`, `antislop-copywriting`, `antislop-layoutmobile`, `sentry-security-review`. antislop active: during (global preference).
  - TDD: `lib/auth.test.ts` dan `tests/db/auth.test.ts` gagal dulu (modul belum ada), lalu lolos.
  - `npm test` 22 lolos; `npm run test:db` (PowerShell) 86 dari 86; `npm run verify` exit 0 (`check-bundle: OK`); `npm audit --audit-level=high` 0 vulnerabilities; `npm run test:e2e` 52 dari 52, dua kali berturut (Chromium 360x800 dan WebKit iPhone), sekitar 37 s.
  - AC US1 (bagian 8):
    - Login benar membuka `/` dengan "Belum ada pengukuran untuk Budi." (`login.spec.ts`; username `"  BUDI "` dinormalisasi).
    - Salah membalas "Username atau password salah", sama untuk username tidak ada dan password salah (`auth.test.ts`, `login.spec.ts`).
    - `is_active=false` dan akun ter-ban membalas "Akun dinonaktifkan. Hubungi admin." tanpa sesi tersisa (`auth.test.ts`).
    - Percobaan ke-6 dalam 15 menit ditolak walau password benar; kegagalan lebih dari 15 menit lalu tidak dihitung; sukses menghapus hitungan (`auth.test.ts`).
    - Tidak ada link daftar dan `/daftar` diarahkan ke login (`login.spec.ts`); sign-up API membalas 422 (T0.6, T0.15).
    - `/akun` tanpa sesi ke `/login?next=%2Fakun`, lalu kembali ke `/akun` setelah login (`login.spec.ts`). `safeNext` menolak `//evil.com`, backslash, `https://evil.com`, tab, dan `javascript:` (`auth.test.ts`).
  - CSP: nonce berbeda di 2 request, semua `<script>` membawa nonce, 0 pesan pelanggaran CSP di console selama login (`headers.spec.ts`, `login.spec.ts`).
  - Akun: radio "Tema" 3 opsi, Gelap bertahan setelah reload; Keluar membalas 303 + `Clear-Site-Data: "cache", "cookies"` (dicek juga dengan curl); tombol back setelah keluar tetap di login; POST `/keluar` dengan `Origin` lain 403 dan sesi tetap (`akun.spec.ts`).
  - A11y: axe 0 serious/critical di `/login`, `/`, `/akun`, terang dan gelap, kedua browser; semua kontrol setinggi 48px atau lebih dengan `cursor: pointer`; `scrollWidth <= innerWidth` di 360 dan 320; viewport tanpa `maximum-scale`; judul unik per halaman; satu `h1`, `main#main`, `aria-current="page"` (`a11y.spec.ts`). Screenshot `docs/evidence/t1-*.png` (data seed, bukan data pribadi).
  - Review keamanan (`owasp-security` + `sentry-security-review`) atas `lib/auth.ts`, `lib/data/auth.ts`, `lib/actions/auth.ts`, `proxy.ts`, `lib/supabase/server.ts`, `app/keluar/route.ts`, `login-form.tsx`: tidak ada temuan high-confidence. Dicek: open redirect (`safeNext` + test), CSRF (Server Action membandingkan Origin; `/keluar` cek Origin), cookie `HttpOnly; SameSite=Lax` dan `Secure` saat `VERCEL=1`, `getClaims` bukan `getSession`, race throttle (insert sebelum count), log tanpa username atau password.
  - Needs verification (dicatat, tidak diubah):
    1. Rate limit Auth Supabase remote dihitung per IP. Semua login datang dari IP Vercel, jadi batas dashboard (default 30 login per 5 menit) berlaku untuk seluruh keluarga, dan orang luar yang mengirim username acak berformat valid bisa menghabiskannya. Usul: cek Authentication > Rate Limits di dashboard. Jika perlu, naikkan batas, atau tolak username yang tidak ada di `app_users` sebelum memanggil Auth (konsekuensi: beda waktu respons bisa membocorkan username yang ada).
    2. Baris `login_attempts` untuk username yang tidak pernah sukses tidak pernah dihapus. Tumbuh pelan, dibatasi rate limit di atas.
  - `ponytail:ponytail-review` (atas diff fase 1): tidak ada abstraksi atau opsi tanpa pemakai; satu shortcut bertanda (`lib/data/profiles.ts`: profil tertua sampai cookie `last_profile` di T3).
  - Delivery Gate antislop (T1.3, T1.5, T1.6, T1.7), dial ENERGY 1 / RHYTHM 1 / MOTION 1 dari DESIGN.md:
    - Block 1 Hard Gate: R-02 PASS (grep em dash di app, components, lib, e2e, README = 0). R-03 PASS (360 dan 320 tanpa overflow, kontrol 48px atau lebih, bottom nav tidak menutupi isi karena `main` diberi padding bawah + safe area). R-17, R-18, R-28, R-36, R-38 PASS (tidak ada angka, testimoni, FAQ, atau klaim). R-23 PASS (wordmark teks, tanpa logo atau avatar). R-24 PASS (nav hanya Beranda dan Akun). R-25 PASS (hanya token DESIGN.md yang sudah diukur di bagian 12; axe color-contrast 0). R-26 PASS (Masuk, Tampilkan, radio Tema, Keluar, link nav, skip link, Coba lagi semua berperilaku; "Catat pengukuran pertama" sengaja belum dirender). R-27 PASS (Beranda: kosong, `loading.tsx` dengan `role="status"`, `error.tsx` + "Coba lagi"). R-32 PASS (`:focus-visible` 3px, skip link, Tab ke semua kontrol). R-33 PASS. R-34 PASS (axe kedua tema, screenshot terang dan gelap). R-35 PASS (click-through tercatat di e2e: Masuk kosong ke error field; salah ke pesan + fokus password; benar ke `/`; Tampilkan ke `aria-pressed`; Gelap ke kelas `dark` yang bertahan; Keluar ke 303 `/login`; back tetap login; nav Akun ke `/akun`). R-37 PASS (DESIGN.md disetujui). R-39 PASS (cursor, `<button>` dan `<a href>`, label terlihat, ikon `aria-hidden`, `lang`, `<title>` unik, landmark, satu `h1`, zoom tidak diblokir). R-40 PASS (tanpa gambar dan script pihak ketiga; performa "not measured").
    - Block 2 Purpose-Gate: R-01 PASS (tanpa gradient atau glow). R-04 PASS (Phosphor bold/fill sesuai pemetaan DESIGN.md: House, UserCircle, Eye/EyeSlash, WarningCircle). R-06 PASS (Plus Jakarta Sans, tanpa mono atau uppercase). R-07, R-08, R-09, R-10, R-13, R-14, R-22 PASS (tidak dipakai). R-12 PASS (tanpa bayangan; inset 1px hanya untuk state tekan). R-19 PASS (hanya transisi warna 150 ms di dalam `prefers-reduced-motion: no-preference`).
    - Block 3 Liveliness: dial dideklarasikan (DESIGN.md); RHYTHM 1 konsisten (semua halaman: h1 + kartu); satu titik fokus per layar (form login, kartu Beranda, kartu Tema); whitespace 24px antar bagian; aksen teal hanya di tombol utama, wordmark, item nav aktif, dan pilihan terpilih; motif identitas (angka tensi) belum muncul karena belum ada pengukuran.
    - Block 4: C-1 sampai C-5 PASS. R-05 PASS (bukan template landing). R-11 PASS (radius 10 dan 14px, tanpa pil). R-15 PASS ("Masuk", "Keluar", "Coba lagi"). R-16 PASS. R-20 PASS (palet dan font DESIGN.md). R-21 PASS (ikut sistem + pilihan 3 tema berfungsi). R-29 PASS. R-30 PASS. R-31 PASS (alasan di DESIGN.md dan komentar kode).
    - Checklist companion (UI, Human, Layoutmobile, Copywriting): semua ya. Teks baru di luar PRD: "Isi username.", "Isi password.", "Tampilkan", "Sedang masuk…", "Gagal masuk. Coba lagi.", "Langsung ke isi", "Data gagal dimuat.", "Memuat…", "Ikut pengaturan HP".
- **Decisions / deviations:**
  - `signIn` membalas `{ ok: true } | { error }` (bentuk PRD §9) dan form bernavigasi dengan `router.replace(safeNext(next))`. Alasan: `redirect()` di Server Action membuat Next mengambil halaman tujuan dari dirinya sendiri lewat `localhost:3000`; di Laptop B koneksi itu timeout 10 s (`UND_ERR_CONNECT_TIMEOUT` di log server) dan login macet.
  - `playwright.config.ts` `workers: 1`. Dengan 2 worker atau lebih, request tertahan sampai 30 s sebelum sampai ke `next start`. Log waktu sementara di proxy (sudah dihapus) menunjukkan 0 sampai 23 ms per request, dan CPU server 0,2 detik dalam 20 s. Penyebab ada di lapisan koneksi Windows mesin ini dan belum ditemukan. `baseURL` `127.0.0.1` dan `next start -H 127.0.0.1` tidak memperbaiki, jadi dikembalikan.
  - `supabase/config.jsonc` `auth.rate_limit.sign_in_sign_ups` dari 30 ke 1000, hanya stack lokal (e2e + test:db login lebih dari 30 kali per 5 menit). Remote tetap nilai dashboard.
  - Tombol "Tampilkan" password tidak ada di PRD. Ditambahkan dari guide `autofill-sign-in-form` ("You should add a Show password toggle") karena pengguna lansia. Owner boleh minta dihapus.
  - Header `Clear-Site-Data` dicek lewat request API Playwright, karena WebKit tidak mengekspos header itu pada redirect yang dilihat lewat event halaman. curl membuktikan header terkirim.
- **Next:** T1.8 bagian owner, lalu item exit gate terakhir.

### 2026-11-27 23:58 · T1.8 · partial
- **Changed:** `supabase/seed.sql` (3 user lokal: `admin_lokal` admin, `siti`, `budi`; profil default dari trigger), `README.md` (tabel user lokal; bagian "Admin pertama di produksi": Add user + SQL `insert into public.app_users`, reset password lewat SQL, buka kunci `login_attempts`, env wajib di Vercel Production).
- **Evidence:** `npm run db:reset` membuat 3 user + 3 profil (dicek dengan `select`). SQL reset password di README diuji di lokal: `POST /auth/v1/token` dengan password baru membalas 200, lalu `db:reset` lagi.
- **Decisions / deviations:** `must_change_password = false` untuk seed dan admin pertama (password dibuat sendiri, bukan sementara). Belum ada yang memaksa ganti password sampai Fase 8.
- **Next:** owner: pastikan `SUPABASE_SECRET_KEY` ada di Vercel Production, buat admin di `tensikami-prod` mengikuti README, deploy, lalu uji login, Akun, tema, Keluar, dan `/akun` tanpa sesi di `https://tensikami.vercel.app`. Setelah deploy ini Production tidak lagi publik (semua halaman minta login). Preview tanpa env Supabase membalas 500 di semua halaman (sesuai keputusan sebelumnya: Preview tanpa variabel).

### 2026-11-27 00:30 · Phase 1 · review fixes
- **Changed:** `lib/data/auth.ts`: username yang tidak ada di `app_users` ditolak sebelum menyentuh `login_attempts` dan Supabase Auth; percobaan yang ditolak throttle dihapus lagi, jadi kunci tidak bisa diperpanjang dan berakhir 15 menit setelah kegagalan ke-5. `proxy.ts`: user bersesi yang membuka `/login?next=<path>` dikirim ke `safeNext(next)`, bukan selalu `/`. `e2e/disabled.spec.ts` baru (akun nonaktif ditolak dan `/akun` tetap minta login; `next` saat sudah login); `playwright.config.ts` memuat `.env.local` untuk spec itu. `tests/db/auth.test.ts`: 2 test baru.
- **Evidence:** `npm run test:db` 88 dari 88; `npm run verify` exit 0; `npm run test:e2e` 56 dari 56. Dari ponytail-review dan ponytail-audit (temuan 1 sampai 5).
- **Decisions / deviations:** username tidak dikenal kini dijawab sedikit lebih cepat daripada password salah (tidak ada panggilan Auth); diterima karena username pendek dan akun dibuat admin. Perubahan ini juga menutup risiko batas login per IP Supabase dihabiskan username acak: panggilan Auth hanya terjadi untuk username nyata, maksimal 5 per 15 menit. Lockout per username oleh orang luar tetap mungkin (konsekuensi D20), dibuka lewat SQL di README. Angka rate limit remote tetap perlu dicek owner di dashboard.
- **Next:** T1.8 bagian owner dan preview.

### 2026-11-27 00:45 · Plan · deviation
- **Changed:** `.githooks/pre-push` (menjalankan `npm run verify` lalu `npm audit --audit-level=high`, berhenti di kegagalan pertama), skrip `hooks:install` di `package.json` (`git config core.hooksPath .githooks`), README Setup lokal. `core.hooksPath` sudah diatur di repo ini.
- **Evidence:** hook dijalankan langsung: `verify` exit 0, `check-bundle: OK`, `found 0 vulnerabilities`.
- **Decisions / deviations:** melengkapi D29 (tanpa CI): gerbang lokal kini otomatis saat push. Hook ada di folder yang ikut ter-commit, tetapi `core.hooksPath` adalah config lokal, jadi mesin lain menjalankan `npm run hooks:install` sekali. `--no-verify` tetap bisa dipakai. Hook tidak menjalankan `test:db` dan `test:e2e` (butuh stack Docker lokal dan lambat); keduanya tetap manual di exit gate fase.
- **Next:** owner commit; T1.8 bagian owner.

### 2026-11-27 01:30 · T1.8 · done
- **Changed:** `.claude/docs/devplan/devplan-tensikami.md` (T1.8 dan item gate deploy ditandai selesai), `README.md` (koreksi: jika `SUPABASE_SECRET_KEY` atau `USERNAME_EMAIL_DOMAIN` kosong, halaman tetap tampil dan login gagal dengan "Gagal masuk. Coba lagi."; sebelumnya tertulis semua halaman 500).
- **Evidence:** owner membuat admin di `tensikami-prod` lewat Dashboard dan SQL `insert into public.app_users ... select ... from auth.users`. Owner login di `https://tensikami.vercel.app` dengan username (bukan email): berhasil, halaman Akun tampil dengan pilihan tema dan tombol Keluar (screenshot dari owner). Env Production di Vercel: `USERNAME_EMAIL_DOMAIN`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (terlihat di daftar, nilai tidak ditampilkan), plus variabel lama `SUPABASE_URL`, `SUPABASE_PROJECT_REF`, `SUPABASE_PUBLISHABLE_KEY` yang tidak dibaca kode.
- **Decisions / deviations:** item gate "Preview deploy" diuji di produksi, bukan Preview. Preview sengaja tanpa env Supabase (D29 dan README), jadi login tidak bisa diuji di Preview. Uji login produksi dilakukan sekali, manual.
- **Next:** Fase 2 (Catat dan riwayat). Owner: hapus variabel Vercel lama yang tidak dipakai kode (`SUPABASE_URL`, `SUPABASE_PROJECT_REF`, `SUPABASE_PUBLISHABLE_KEY`) jika sudah yakin.

### 2026-11-28 03:00 · T2.1 sampai T2.12 · done
- **Changed:** `lib/bp.ts`, `lib/range.ts`, `lib/schemas.ts` (`makeReadingSchema(timeZone)`), `lib/data/readings.ts`, `lib/data/active-profile.ts`, `lib/data/account.ts`, `lib/actions/readings.ts` (`lib/data/profiles.ts` dihapus, digantikan resolver); `app/(app)/catat/` (page, loading), `app/(app)/riwayat/(list)/` (page, loading, error), `app/(app)/riwayat/[id]/edit/page.tsx`, `app/(app)/(beranda)/` (Beranda dan loading dipindah ke route group), `app/(app)/not-found.tsx`; `components/readings/` (reading-form, bp-category-chip, measurement-guide, catat-flow, latest-reading-card, reading-list, edit-reading-form, igd-warning), `components/shell/` (confirm-dialog, offline-banner, app-shell dengan Toaster, bottom-nav), `components/ui/` (field-error, popover, sonner); test `lib/*.test.ts`, `tests/db/readings.test.ts`, `tests/db/active-profile.test.ts`, `e2e/catat.spec.ts`, `e2e/riwayat.spec.ts`, `e2e/a11y.spec.ts`; dependency `date-fns` 4.4.0, `@date-fns/tz` 1.5.0 (bagian 3); screenshot `docs/evidence/t2-*.png`; `.prettierignore` (`.superpowers/`).
- **Evidence:** dikerjakan dalam 4 batch subagent (Opus, effort xhigh, permintaan owner), setiap batch direview spec + kualitas, lalu review seluruh fase dan satu gelombang fix. Hasil akhir: `npm run verify` exit 0; `npm test` 94/94; `npm run test:db` (PowerShell) 121/121; `npm run test:e2e` 140/140 (Chromium 360x800 dan WebKit iPhone). Delivery Gate antislop PASS per batch (laporan di `.superpowers/sdd/devplan-tensikami/batch-*-report.md`, folder lokal yang tidak di-commit). Seed `budi` tetap tanpa pengukuran; spec fase 2 membuat user uji sendiri.
- **Decisions / deviations:**
  - Waktu ukur diisi sebagai waktu dinding `YYYY-MM-DDTHH:mm` di zona akun; server membaca zona dari `app_users.timezone`, tidak dari client.
  - Saran selisih SYS > 10 mmHg tampil langsung di form saat `seq=2`. Toast "Tersimpan" dengan aksi "Catat pengukuran ke-2" hanya muncul setelah simpan pertama.
  - "Lihat semua" memakai `?range=all`; filter `?range=7|30|90` dan `?from=&to=`.
  - Peringatan IGD juga tampil setelah mengubah pengukuran ke nilai sangat tinggi.
  - Update tidak pernah mengubah `profile_id`.
  - Halaman edit dengan id milik akun lain atau tidak ada membalas HTTP 404. Caranya: `loading.tsx` dibatasi ke Beranda dan daftar Riwayat lewat route group; tanpa itu streaming membuat status 200.
  - Teks baru di luar PRD, untuk ditinjau owner: pesan validasi field ("Isi SYS.", "SYS harus angka 50 sampai 299.", "DIA harus lebih kecil dari SYS.", "Waktu ukur tidak boleh lebih dari 5 menit ke depan.", dan lainnya), "Gagal menghapus. Coba lagi.", "Pengukuran tidak ditemukan. Mungkin sudah dihapus.", "Halaman tidak ditemukan", "Kembali ke Riwayat".
  - Sisa yang diketahui: pesan error 5 menit memanjang jadi 2 baris di layar 360px dan masih menggeser radio periode satu baris. Minor ditunda: link `seq=2` lama mengisi waktu lampau; tombol tutup toast 48px menutupi ikon; teks 404 khusus pengukuran; `addDays` di `lib/range.ts` memakai zona server; nav punya 4 item sehingga Catat belum benar-benar di tengah.
  - Pelanggaran proses: satu subagent menjalankan `git checkout --` tanpa path. Tidak ada yang berubah (diff dicek utuh).
- **Next:** owner commit. Owner: T2.13 (stopwatch 5 kali di HP, median ≤ 20 s) dan uji deploy exit gate (catat 2 pengukuran berurutan, ubah 1, hapus 1, keyboard saja). Lalu Fase 3.

### 2026-11-28 09:00 · T2.13 dan uji deploy keyboard · done (konfirmasi owner)
- **Changed:** `.claude/docs/devplan/devplan-tensikami.md` (T2.13 dan item gate "Preview deploy" dicentang).
- **Evidence:** owner mengonfirmasi di chat: T2.13 sudah oke, dan uji deploy hanya dengan keyboard (2 pengukuran berurutan lewat "Catat pengukuran ke-2", ubah 1, hapus 1) sudah oke. Deploy produksi `https://tensikami.vercel.app`. Build Vercel untuk commit Fase 2 sukses (41 detik).
- **Decisions / deviations:** angka median T2.13 tidak diberikan owner, jadi `docs/evidence/catat-timing.md` belum dibuat dan tidak ada angka yang dicatat. Owner diminta menambahkan median (lima pengukuran) di file itu atau di chat. Uji deploy dilakukan di produksi, bukan Preview (sama seperti T1.8). Peringatan Vercel `cache-dir` berasal dari environment build, bukan repo.
- **Next:** centang AC US2 dan US3 di bagian 8 (belum diperiksa ulang dalam entri ini), lalu Fase 3.

### 2026-11-28 09:20 · Phase 2 exit gate · AC US2 dan US3
- **Changed:** `.claude/docs/devplan/devplan-tensikami.md` (item exit gate "Semua AC US2 dan US3 dicentang dengan bukti" dicentang). Kotak AC di PRD §13 tidak diubah, sama dengan cara US1 di Fase 1.
- **Evidence (AC bagian 8, nama test persis):**
  - US2 field berurutan dengan label persis, keyboard angka: `e2e/catat.spec.ts` "the three numbers come in order with exact labels and keyboard hints", "a 3-digit SYS does not move focus on its own", "the Next key moves to the next number, it does not submit"; keyboard angka di HP nyata dikonfirmasi owner (entri 09:00).
  - US2 waktu ukur default sekarang, bisa diubah, ≤ 5 menit ke depan: `e2e/catat.spec.ts` "the default measured time is now in the account zone", "a measured time more than 5 minutes ahead is rejected"; `lib/schemas.test.ts` (pesan "Waktu ukur tidak boleh lebih dari 5 menit ke depan.").
  - US2 validasi 50-299, 30-200, 30-200, SYS > DIA, pesan per field: `lib/schemas.test.ts` (49/50, 299/300, 29/201, "12a"); `e2e/catat.spec.ts` "DIA not below SYS is rejected on the DIA field", "an error shows after blur...", "submit with empty fields focuses the first invalid field..."; `tests/db/constraints.test.ts`.
  - US2 opsi lanjutan tertutup (manset, detak, catatan ≤ 500, Lengan, Sudah minum obat): `e2e/catat.spec.ts` "advanced options are closed by default and hold every field", "the note counter counts characters up to 500".
  - US2 periode otomatis dan bisa diubah: `lib/bp.test.ts` (`defaultPeriod`), `e2e/catat.spec.ts` "period follows the measured hour until the user picks one".
  - US2 chip kategori dengan info: `lib/bp.test.ts` (nilai batas Tabel 1), `e2e/catat.spec.ts` "the category chip shows for a valid pair and the popover opens by tap and Enter", "the chip reads the worse of SYS and DIA".
  - US2 panduan ukur 3 kunjungan: `e2e/catat.spec.ts` "the guide opens on visits 1 to 3 and is closed from visit 4".
  - US2 toast "Catat pengukuran ke-2" (profil, periode, lengan, +1 menit), saran selisih > 10 mmHg, tanpa konfirmasi duplikat dari aksi itu: `e2e/catat.spec.ts` "save shows a lasting toast whose action prefills the second measurement"; `tests/db/readings.test.ts` "seq=2 skips the check" dan `getSessionSystolic`. Koreksi bagian 8: baris "Selisih SYS > 10 mmHg" menyebut `lib/bp.test.ts` dan T4.1, tetapi buktinya ada di `e2e/catat.spec.ts` dan `tests/db/readings.test.ts` (`getSessionSystolic`); sesi HBPM penuh tetap T4.1.
  - US2 simpan sukses, toast, Beranda, kartu terakhir: `e2e/catat.spec.ts` "save creates the reading and lands on Beranda for the same profile", "Beranda shows the empty state button, then the latest reading after a save".
  - US2 duplikat ±2 menit: `tests/db/readings.test.ts` (`needsConfirm`), `e2e/catat.spec.ts` "a second save in the same minute asks in a dialog; Escape closes, confirm saves".
  - US2 ≥ 180 atau ≥ 110 peringatan IGD: `lib/bp.test.ts` (`isVeryHigh`), `e2e/catat.spec.ts` "a very high reading shows the IGD warning before Beranda...", "a DIA of 110 alone also warns..."; juga saat ubah: `e2e/riwayat.spec.ts` "editing to a very high reading shows the IGD warning...".
  - US2 gagal jaringan: `e2e/catat.spec.ts` "a network failure keeps the inputs and Coba lagi saves", "an { error } result from the action shows the same message and retry".
  - US3 per tanggal lokal, terbaru dulu, 30 hari: `e2e/riwayat.spec.ts` "groups by local date, newest first, 30 days by default", "7, 30, 90 days and a custom range live in the URL".
  - US3 isi baris: `e2e/riwayat.spec.ts` "a row shows time, SYS/DIA, PULSE, chip and the irregular heartbeat text".
  - US3 ubah form terisi, `updated_at`: `e2e/riwayat.spec.ts` "Ubah opens the filled form and saving moves updated_at"; `tests/db/readings.test.ts` "changes the values and moves updated_at".
  - US3 hapus dengan konfirmasi tanpa reload: `e2e/riwayat.spec.ts` "Hapus asks first with focus on Batal, Escape keeps the row, confirm removes it without a reload".
  - US3 RLS 2 akun: `tests/db/rls.test.ts`; `tests/db/readings.test.ts` (user B tidak bisa ubah/hapus milik A, insert ke profil asing ditolak dengan kode 42501); `e2e/riwayat.spec.ts` "another account's reading and an unknown id are 404".
  - Hasil run terakhir atas kode yang di-commit (6f07577): unit 97, `test:db` 122, `test:e2e` 140 (run penuh sebelum perubahan batas 1000 baris; setelahnya `e2e/riwayat.spec.ts` 18 lolos).
- **Decisions / deviations:** none.
- **Next:** item exit gate tersisa: "`npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0" (perlu satu run penuh e2e atas commit terakhir) dan "ponytail-review; antislop Delivery Gate; cek modern-web-guidance" (dikerjakan per batch, belum dicentang). Median T2.13 masih ditunggu owner.

### 2026-11-28 14:10 · Phase 2 exit gate · verify, test:db, test:e2e
- **Changed:** `.claude/docs/devplan/devplan-tensikami.md` (item exit gate "`npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0" dicentang).
- **Evidence:** run penuh atas commit `6f07577` plus perubahan plan, Supabase lokal hidup: `npm run verify` exit 0 (`check-bundle: OK`, 5 pola); `npm test` 97 dari 97; `npm run test:db` (PowerShell) 122 dari 122; `npm run test:e2e` 140 dari 140 (Chromium 360x800 dan WebKit iPhone, 3,7 menit).
- **Decisions / deviations:** none.
- **Next:** exit gate tersisa: "ponytail-review; antislop Delivery Gate; cek modern-web-guidance" (dikerjakan per batch, belum dicentang) dan median T2.13 dari owner.

### 2026-11-28 14:30 · Phase 2 exit gate · review dan T2.13
- **Changed:** `.claude/docs/devplan/devplan-tensikami.md` (item exit gate "ponytail:ponytail-review; antislop Delivery Gate + checklist companion; cek modern-web-guidance" dicentang).
- **Evidence:** review per batch (`batch-1-report.md` sampai `batch-4-report.md`, `final-fix-report.md` di folder lokal `.superpowers/`), review seluruh fase dan re-review gelombang fix (satu temuan parsial diperbaiki), dan `ponytail-review` atas perubahan terakhir (batas 1000 baris, `shiftDay`). Owner menerima ini sebagai pemenuhan item.
- **Decisions / deviations:** owner memilih melewati angka median T2.13. `docs/evidence/catat-timing.md` tidak dibuat, tidak ada angka yang dicatat. Konfirmasi owner untuk T2.13 tetap tercatat di entri 09:00. Catatan: item modern-web-guidance dicek lewat review, bukan lewat tool search terpisah.
- **Next:** Fase 3 (profil keluarga dan pemilih profil). Perubahan plan ini belum di-commit.

### 2026-11-28 07:59 · T3.1 sampai T3.5 · done
- **Changed:** `lib/profile.ts` + `lib/profile.test.ts` (`todayIn`, `ageOn`, `bmi`, `bmiLabel`, `nicknameFromFullName`, `parseDecimal`, `formatDecimal`, `isProfileComplete`, `pickActiveProfile`); `lib/schemas.ts` + `lib/schemas.test.ts` (`makeProfileSchema(today)`); `lib/data/profiles.ts` (dibuat lagi: list, create, update, delete), `lib/actions/profiles.ts`, `lib/data/active-profile.ts` (memakai `pickActiveProfile`); `tests/db/profiles.test.ts`; `proxy.ts` (cookie `last_profile`); `app/(app)/layout.tsx` (daftar profil + cookie ke AppShell), `app/(app)/profil/` (page, loading), `app/(app)/akun/page.tsx` (tautan "Kelola profil"); `components/profiles/` (profile-form, profile-list, profile-switcher), `components/shell/app-shell.tsx`, `components/shell/confirm-dialog.tsx` (varian `typeToConfirm`), `components/readings/reading-form.tsx` (handler `onConfirm` dibungkus untuk tipe baru); `e2e/profil.spec.ts`, `e2e/a11y.spec.ts` (`/profil`, dialog ProfileForm, menu ProfileSwitcher, kursor kontrol nonaktif).
- **Evidence:** `npm run verify` exit 0 (`check-bundle: OK`, 5 pola); `npm test` 125 dari 125; `npm run test:db` 129 dari 129; `npm run test:e2e` 155 dari 156 pada run penuh. Yang gagal: `catat.spec.ts` "an error shows after blur..." di WebKit, saat login (`not.toHaveURL(/login/)`); diulang, `catat.spec.ts` WebKit 26 dari 26. Satu run sebelumnya juga punya timeout `page.goto` di `a11y.spec.ts` WebKit; diulang, 34 dari 34. Keduanya stall login/navigasi lokal yang sudah dicatat di `playwright.config.ts`, bukan dari perubahan fase ini. `e2e/profil.spec.ts` + `e2e/a11y.spec.ts` 50 dari 50 setelah perbaikan terakhir. Tidak ada em dash di file baru. Konsol tanpa pelanggaran CSP di alur profil (`collectCspViolations`).
- **AC US4 (bagian 8, nama test persis):**
  - Profil default dengan nama tampilan: `tests/db/triggers.test.ts` (T0.7).
  - Form 6 field, nama panggilan dari kata pertama, `inputmode="decimal"` + satuan cm/kg terlihat, umur dan IMT read-only: `e2e/profil.spec.ts` "tambah profil Bapak, pindah profil, data terpisah, profil terakhir bertahan"; `lib/profile.test.ts`.
  - Validasi tanggal lahir, tinggi, berat, 1 desimal koma/titik, pesan Indonesia: `lib/schemas.test.ts` "makeProfileSchema"; `tests/db/profiles.test.ts` "rejects invalid input with the schema message"; error setelah blur di `e2e/profil.spec.ts`.
  - `weight_updated_at` hanya berubah saat berat berubah: `tests/db/profiles.test.ts` "changing the weight sets weight_updated_at, other fields do not"; `tests/db/triggers.test.ts`.
  - Ajakan "Lengkapi data diri agar analisis AI lebih akurat." + "Lengkapi data": `e2e/profil.spec.ts` (profil default).
  - ProfileSwitcher menampilkan nama panggilan dan mengganti data Beranda, Riwayat, Catat: `e2e/profil.spec.ts`. Ekspor menyusul di T5.6.
  - Profil aktif bertahan setelah app ditutup: `e2e/profil.spec.ts` (konteks browser baru dari `storageState`, tanpa `?p=`).
  - Hapus dengan mengetik nama panggilan, pengukuran ikut terhapus, profil terakhir tidak bisa dihapus: `e2e/profil.spec.ts` "hapus profil butuh nama panggilan, profil terakhir tidak bisa dihapus"; `tests/db/profiles.test.ts` "needs the matching nickname and takes the readings with it", "the last profile cannot be deleted", "user B cannot delete user A's profile", "user B cannot change user A's profile".
  - Unit test umur (sebelum dan pada hari ulang tahun, 29 Februari) dan IMT 170/65 = 22,5: `lib/profile.test.ts`.
- **Decisions / deviations:**
  - Cookie `last_profile` ditulis di `proxy.ts` untuk setiap request bersesi dengan `?p=` berbentuk uuid (httpOnly, `sameSite: lax`, 400 hari, `secure` mengikuti `sessionCookieOptions`). Satu tempat, jadi tautan notifikasi `/catat?p=` juga mengingat profil. Id asing atau terhapus diabaikan resolver.
  - Layout tidak menerima `searchParams`, jadi ProfileSwitcher (client) memakai `pickActiveProfile` yang sama dengan resolver server, dari `?p=` lalu cookie.
  - DropdownMenu ProfileSwitcher `modal={false}`: mode modal Radix memberi `aria-hidden` ke halaman yang kontrolnya masih bisa difokus (axe `aria-hidden-focus`).
  - Dialog hapus profil: fokus awal di field "Ketik <nama> untuk menghapus" (kontrol pertama), bukan "Batal". Tombol hapus nonaktif sampai teks cocok, dan field ada di luar `<form method="dialog">` sehingga Enter tidak menutup dialog. Server mengecek ulang nama panggilan (`trim`, peka huruf besar).
  - Umur 29 Februari dihitung naik pada 1 Maret di tahun bukan kabisat.
  - `shortcut:` hapus profil memakai hitung lalu hapus, tidak atomik (dua tab menghapus dua profil terakhir bersamaan bisa menyisakan 0). Dicatat di `lib/data/profiles.ts`.
  - Teks baru di luar PRD, untuk ditinjau owner: "Tambah profil", "Ubah profil", "Simpan profil", "Pilih profil", "Kelola profil", "Data diri lengkap.", "Umur belum diisi", "Profil terakhir tidak bisa dihapus. Tambah profil lain dulu.", "Hapus profil <nama>?", "Semua pengukuran <nama> ikut terhapus dan tidak bisa dikembalikan.", "Ketik <nama> untuk menghapus", "Nama panggilan tidak cocok.", "Profil tidak ditemukan. Mungkin sudah dihapus.", pesan validasi profil ("Isi nama lengkap.", "Tinggi badan harus 50 sampai 250 cm.", "Berat badan harus angka, paling banyak 1 angka di belakang koma.", "Tanggal lahir paling awal 1 Januari 1900.", "Tanggal lahir tidak boleh di masa depan.", dan lainnya).
  - Lingkungan: `npm test` dari Git Bash (`cd /d/...`) gagal di semua suite (`Cannot read properties of undefined (reading 'config')`) karena huruf drive `D:` vs `d:`; dari PowerShell lolos. Semua run di atas memakai PowerShell.
  - modern-web-guidance: guide `dialog` dan `platform-controls-dismiss-dialog` dipakai (native `<dialog>` + `showModal()`, tanpa `role="dialog"`, Escape bawaan); guide `forms` tidak diambil terpisah, pola form mengikuti ReadingForm fase 2.
- **Review:** `ponytail:ponytail-review` atas fase 3: tanpa must-fix, verdict Ship. Temuan: (1) tanggal lahir "hari ini" ditolak check DB `current_date` (UTC) antara 00.00 dan 07.00 WIB, user hanya melihat "Gagal menyimpan. Coba lagi."; hanya untuk bayi lahir hari ini, ditunda; (2) daftar profil dibaca dua kali per halaman (layout + `resolveActiveProfile`), nice to have. `ponytail:ponytail-audit` repo: tanpa must-fix; selain (1) dan (2), baris gagal di `login_attempts` tidak pernah dihapus untuk username yang tidak pernah berhasil masuk (tumbuh pelan). Antislop Delivery Gate PASS (dilaporkan di chat). modern-web-guidance: `dialog` diambil; `forms` mengikuti pola ReadingForm yang sudah dicek di fase 2.
- **Next:** owner commit. Exit gate tersisa: uji deploy (buat profil "Bapak", catat untuk Bapak, pindah ke profil sendiri, data terpisah, tutup dan buka ulang tetap di profil terakhir).

### 2026-11-29 09:00 · Phase 3 exit gate · uji deploy dan penutupan
- **Changed:** `.claude/docs/devplan/devplan-tensikami.md` (item gate "Preview deploy" dicentang). Perbaikan di commit `5c101a9`: `app/(app)/catat/page.tsx` (`key={profile.id}` pada `CatatFlow`), `e2e/profil.spec.ts` (tes pindah profil di Catat).
- **Evidence:** owner mengonfirmasi di chat: `supabase db push` migrasi 0002 sudah dijalankan di lokal dan remote, dan uji deploy oke di produksi `https://tensikami.vercel.app`. Temuan dari uji HP: setelah pindah profil di halaman Catat, form masih memakai `profileId` profil lama (`useForm` hanya membaca `defaultValues` saat mount), sehingga cek duplikat membaca profil lama dan simpan akan masuk ke profil yang salah. Dikonfirmasi lewat query produksi (Syakir 2 pengukuran milik owner, Annisa 0; tidak ada data salah tersimpan). Diperbaiki dengan `key`, lalu uji ulang di HP oke.
- **Decisions / deviations:** uji deploy dilakukan di produksi, bukan Preview (sama seperti T1.8 dan fase 2). Tes e2e regresi belum terbukti gagal tanpa perbaikan, karena server lokal lama tidak bisa dihentikan di sesi itu; bukti utamanya adalah data produksi dan uji HP.
- **Next:** Fase 3 ditutup. Mulai Fase 4 (Dasbor) dari T4.1.

### 2026-11-29 10:00 · Plan · sync (versi 2)
- **Changed:** PRD ke Draft v1.1: tambah J6, US12, bagian Panduan di §3, §6, §7, §8, §10, §12, §13, §14, §15. Rencana: header (plan versi 2), ringkasan dan tabel fase (fase 8B), D30, bagian 4 (peta skill), 5.6 (unit test dan e2e Panduan), Phase 8B (T8B.1 sampai T8B.4), T9.7 dan T9.8, bagian 8 (baris US12), bagian 9 (R37 sampai R40).
- **Evidence:** diff dua file dokumen saja; tanpa perubahan kode, tanpa task `[x]` atau `[~]` yang diubah. Bagian 8 memuat 14 baris US12 untuk 14 AC baru PRD.
- **Decisions / deviations:** (1) Fase baru bernama 8B, bukan penomoran ulang, karena entri log lama (append-only) merujuk T9.x. (2) Panduan setelah fase 8 karena isinya menjelaskan fitur fase 4 sampai 8; owner boleh memajukannya (R38). (3) Tanpa item bottom nav; pintu masuk Akun dan tautan "Pelajari" (R39). (4) Isi Konsensus dibatasi ke bagian A referensi; tinjauan dokter masuk T9.7 (R37). Semua asumsi ini murah diubah.
- **Next:** mulai Fase 4 dari T4.1 (tidak berubah). T8B.1 menunggu fase 8, atau keputusan owner untuk memajukannya.

### 2026-11-29 15:30 · Plan · sync (versi 3)
- **Changed:** PRD ke Draft v1.2: acuan klinis utama PNPK Hipertensi Dewasa 2026 (§6, §9 Gemini, §12, §13, §14, §15). Rencana: header (plan versi 3), ringkasan dan tabel fase (fase 4 dan 8B), D9 (sumber), D31 baru, 5.3 (warna dan teks Pengingat), 5.6 (nilai test kategori dan status rerata), Phase 4 (T4.0 baru, Goal, Covers, Verify T4.4), Phase 8B (Goal, Refs dan Verify T8B.1, T8B.3, exit gate), T9.7, bagian 8 (US2 chip, US5 status dan nilai test, US12 sumber), bagian 9 (R7, R9 resolved, R10, R40, R41 sampai R43 baru).
- **Evidence:** diff dua file dokumen saja; tanpa perubahan kode. Tidak ada task `[x]` atau `[~]` yang dihapus atau diubah statusnya. T2.1 dan T2.6 tetap `[x]`; perubahan kodenya dikerjakan di T4.0.
- **Decisions / deviations:** (1) Keputusan owner 2026-11-29: opsi C1-c dengan label "Meningkat" (D31). (2) Perubahan kategori menjadi task baru T4.0 di awal fase 4, bukan membuka ulang T2.1, karena fase 2 sudah ditutup dan log append-only. (3) Ambang 135/85 dan 180/110 tidak berubah. (4) Waktu minum obat dan batas DIA 70 menunggu dokter (R41, R42); teks Panduan ukur tidak diubah dulu. Referensi baru: `referensi-pnpk-hipertensi-2026.md`, `referensi-inash-2024-hipertensi-resisten.md`.
- **Next:** T4.0, lalu T4.1.

### 2026-11-29 16:10 · Plan · sync (versi 4)
- **Changed:** PRD ke Draft v1.3: field `medicationTiming` ('sebelum' | 'sesudah' | null) menggantikan `medicationTaken` (§6 Panduan ukur, §8, §13 US2 dan US7 dan US12, §14, §15). Rencana: header (plan versi 4), D32 baru, 5.4 (radio dan kotak centang), Phase 4 (T4.0b baru, Covers), kolom PDF di T5.x, T9.7, bagian 8 (US2), bagian 9 (R41 dan R42 resolved, R44 baru).
- **Evidence:** diff dua file dokumen saja; tanpa perubahan kode. Tidak ada task `[x]` atau `[~]` yang dihapus atau diubah statusnya. `T2.6` tetap `[x]`; perubahan kode field obat dikerjakan di T4.0b.
- **Decisions / deviations:** (1) Keputusan owner 2026-11-29: tidak semua pengguna minum obat, jadi aplikasi tidak memilih antara PNPK (sebelum) dan PERHI (sesudah); form Catat mencatat lewat kotak centang. (2) Tafsiran: satu kotak centang "Saya minum obat tensi" yang membuka radio Sebelum / Sesudah, karena dua kotak centang "sebelum" dan "sesudah" bisa dicentang bersamaan. Murah diubah. (3) Perubahan skema lewat migrasi `0003`, `0001` tidak diubah. (4) Batas DIA 70 disetujui owner (R42). (5) Teks Panduan ukur pagi tidak lagi menyebut urutan obat.
- **Next:** T4.0, lalu T4.0b, lalu T4.1.

### 2026-11-29 15:20 · T4.0 sampai T4.5 · done
- **Changed:** T4.0: `lib/bp.ts` (`meningkat`, batas 120/70), `lib/bp.test.ts`, `components/readings/bp-category-chip.tsx` (teks PNPK 2026 + penjelasan Meningkat), `app/globals.css` dan `DESIGN.md` (`cat-meningkat`, hex sama), `e2e/catat.spec.ts`. T4.0b: `supabase/migrations/20261129090000_0003_medication_timing.sql`, `lib/database.types.ts` (dibuat ulang), `lib/schemas.ts`, `lib/data/readings.ts`, `components/readings/reading-form.tsx` (kotak centang + radio), `components/readings/measurement-guide.tsx` (`MEASUREMENT_STEPS`), `app/(app)/catat/page.tsx`, `app/(app)/riwayat/[id]/edit/page.tsx`, tes unit, db, e2e. T4.1: `lib/bp.ts` (`toSessions`, `homeBp`, `homeBpStatus`, `readingStats`, `bigSystolicGap`, `systolicTrend`). T4.2 sampai T4.5: `components/dashboard/` (range-tabs, bp-chart, bp-chart-plot, home-bp-card, stats-summary), `app/(app)/(beranda)/page.tsx` dan `loading.tsx`, `app/(app)/riwayat/(list)/page.tsx` (memakai RangeTabs), `lib/data/readings.ts` (`listReadings` ikut memilih `period`), `components/ui/switch.tsx`, `e2e/beranda.spec.ts`, `package.json` (recharts 3.11.1, react-is 19.3.1, sesuai bagian 3).
- **Evidence:** `npm run verify` exit 0 (`npm test` 153 dari 153, `check-bundle: OK`); `npm run test:db` 134 dari 134; `npm run test:e2e` 170 dari 170 (Chromium 360 dan WebKit). Test-first: `lib/bp.test.ts` kategori gagal 3 lalu lolos; sesi/HBPM/statistik gagal 21 lalu lolos; `lib/schemas.test.ts` dan `tests/db/readings.test.ts` gagal lalu lolos. `systolicTrend` ditulis bersama tesnya (tidak dibuktikan merah dulu). Backfill 0003 diuji di Supabase lokal sebelum migrasi: 3 baris contoh `true`, `false`, `null` menjadi `'sesudah'`, `null`, `null`; `updated_at` tidak berubah (trigger dimatikan selama backfill); baris contoh lalu dihapus. Lokal tidak punya baris `false` lain (R44: jumlah baris produksi dicek saat `db push`). `grep "normal-tinggi"` dan `grep "medicationTaken\|medication_taken"` di app, components, lib, tests, e2e, DESIGN.md kosong (kecuali migrasi 0001 dan 0003). Screenshot grafik 360px tema terang dan gelap dicek manual.
- **AC US5 (nama test persis):**
  - Grafik SYS dan DIA, rentang 7/30/90, PULSE lewat toggle; 360px tanpa scroll horizontal; `aria-label` berisi rerata dan arah tren; tooltip tanggal, jam, SYS/DIA, PULSE, jumlah pengukuran: `e2e/beranda.spec.ts` "the chart plots sessions, names its summary, toggles PULSE and fits 360px".
  - Garis acuan 135/85 "Batas tensi rumah": test yang sama (dua `ReferenceLine`, legenda "Batas tensi rumah (135/85)").
  - Nilai sesi (D8): `lib/bp.test.ts` "toSessions"; tooltip "2 pengukuran" di e2e.
  - Rerata pagi, malam, gabungan tanpa hari pertama; status; data kurang: `e2e/beranda.spec.ts` "7 days of data show the home averages, the status and the summary", "2 days of data show the not-enough text instead of numbers"; `lib/bp.test.ts` "homeBp", "homeBpStatus".
  - Ringkasan min, maks, jumlah, rerata nadi, rerata tekanan nadi: `lib/bp.test.ts` "readingStats"; e2e "7 days of data...".
  - Unit test batas kategori, sesi, hari pertama, batas 3 hari: `lib/bp.test.ts`.
  - Empty state dan skeleton: e2e "a range without readings says so, and a profile without readings shows the first-reading button"; `app/(app)/(beranda)/loading.tsx` (statis, urutan kartu sama).
- **Decisions / deviations:**
  - Path Beranda tetap `app/(app)/(beranda)/page.tsx` (route group dari fase 2), bukan `app/(app)/page.tsx`. Error "Coba lagi" memakai `app/(app)/error.tsx` yang sudah ada.
  - Satu query readings per request, kecuali rentang kosong: baru saat itu `getLatestReading` dipanggil untuk kartu pengukuran terakhir.
  - Rerata gabungan = rerata semua sesi pagi dan malam (bukan rerata dari rerata pagi dan rerata malam). Hari dihitung dari sesi pagi/malam, hari pertama = tanggal lokal pertama yang punya pengukuran apa pun (termasuk `lainnya`). Murah diubah; ikut dicek dokter bersama R26/R27.
  - Ringkasan min/maks dihitung per pengukuran (bukan sesi), SYS dan DIA terpisah, ditampilkan sebagai tabel Terendah/Tertinggi.
  - Field obat: satu field `medicationTiming`; kotak centang aktif tanpa pilihan disimpan sebagai `""` di form dan ditolak schema dengan "Pilih sebelum atau sesudah minum obat.". Error dihubungkan ke radio lewat `aria-describedby` (`aria-invalid` tidak didukung role radio, lint `jsx-a11y`).
  - Garis acuan tidak diberi label di dalam plot (menimpa titik di 360px); dinamai lewat legenda dan tick 85/135 di sumbu Y. Garis acuan titik-titik `2 4`, PULSE putus-putus `6 4`.
  - Warna grafik memakai token yang ada (lihat DESIGN.md bagian 11); validator `dataviz` menolaknya sebagai palet kategorikal, identitas dijaga posisi (SYS > DIA), pola garis, dan legenda. Ditambahkan ke DESIGN.md bagian 13 butir 4, **menunggu persetujuan owner**.
  - `components/ui/switch.tsx`: varian `data-checked:` shadcn tidak cocok dengan Radix 1.8 (`data-state`), track tidak tampil; diganti `data-[state=checked]:`. Ukuran default 48x28 (thumb 24) untuk lansia, gerak hanya `motion-safe`.
  - Sumbu X: domain hari lokal penuh sampai akhir hari ini, 4 tick tanggal di tengah hari; `Date.now()` di render ditolak lint `react-hooks/purity`.
  - `e2e/catat.spec.ts`: locator "Opsi lanjutan" dipersempit ke `summary`, karena Panduan ukur kini menyebut "Opsi lanjutan".
  - Teks baru di luar PRD, untuk ditinjau owner: "Grafik tensi", "Tiap titik adalah satu sesi (pengukuran berjarak paling lama 10 menit). Warna titik mengikuti kategori; ketuk titik untuk melihat angkanya.", "Batas tensi rumah (135/85)", "Gabungan pagi dan malam", "Pagi", "Malam", "Belum ada", "Dari <n> hari, tanpa hari pertama di rentang ini.", "Ringkasan", "Terendah", "Tertinggi", "Jumlah pengukuran", "Rerata nadi", "Rerata tekanan nadi (SYS − DIA)", "Lihat riwayat", "Waktu ukur terhadap obat", ringkasan grafik "Grafik tensi <n> hari terakhir, <n> sesi. Rerata <s>/<d>. SYS cenderung naik/turun/stabil." dan "Belum cukup sesi untuk melihat arah.".
- **Review:** belum. Exit gate tersisa: `ponytail:ponytail-review`, checklist companion antislop, `modern-web-guidance` (`performance`, `accessibility`), checklist `dataviz`, persetujuan warna grafik, dan uji deploy.
- **Next:** owner menjalankan `supabase db push` (migrasi 0003) **sebelum** deploy kode ini, lalu commit. Kode baru membaca `medication_timing`; tanpa migrasi, simpan dan ubah pengukuran gagal di produksi.

### 2026-11-29 17:30 · Phase 4 exit gate · review dan perbaikan

- **Changed:** `components/dashboard/bp-chart.tsx` (kunci warna kategori, `<figure>` dengan `<figcaption>` berisi ringkasan), `components/dashboard/bp-chart-plot.tsx` (label SYS dan DIA di titik terakhir), `components/readings/reading-form.tsx` ("Opsi lanjutan" terbuka sendiri saat pilihan obat kosong), `components/dashboard/range-tabs.tsx` (`CHOSEN` diekspor, dipakai Riwayat), `e2e/catat.spec.ts` (tes baru untuk Opsi lanjutan tertutup).
- **Evidence:** `ponytail:ponytail-review` 6 temuan, semua ditangani kecuali temuan 3 (lihat bawah). Delivery Gate antislop dan checklist companion: PASS setelah temuan 1 dan 2. `modern-web-guidance` (`performance`, `accessibility`, `switch`): PASS. `dataviz`: validator menolak palet kategorikal (sudah dicatat sebagai deviasi T4.3); kunci warna kategori kini ada. `npm run build`, `npm run verify` exit 0; `npx playwright test e2e/catat.spec.ts e2e/beranda.spec.ts` 66 dari 66, `e2e/riwayat.spec.ts` lolos.
- **Decisions / deviations:** (1) Migrasi 0004 (hapus `medication_taken`) sudah di-push ke remote bersama 0003, sebelum kode baru live. Kode produksi lama gagal menyimpan dan mengubah pengukuran sampai kode ini di-deploy. Migrasi tidak diubah. Pelajaran: pisahkan `db push` 0003 dan 0004 dengan deploy di antaranya. (2) Label SYS dan DIA di titik terakhir belum dicek mata di 360px. (3) Tema gelap belum dirender dan dilihat.
- **Next:** deploy kode ke Vercel segera; lalu uji preview exit gate (profil 7 hari menampilkan rerata, 2 hari menampilkan pesan, grafik terbaca di HP 360px).

### 2026-11-29 17:45 · T5.1 sampai T5.6 · done
- **Changed:** T5.1: `public/fonts/PlusJakartaSans-{Regular,SemiBold,Bold}.ttf`, `public/fonts/OFL.txt`. T5.2: `lib/chart-geometry.ts` + test. T5.3: `lib/report.ts` + test; `lib/bp.ts` (`HomeBp.sessions`, `HOME_BP_STATUS_TEXT`, `HOME_BP_NOT_ENOUGH_TEXT`, dipakai bersama `components/dashboard/home-bp-card.tsx`), `lib/range.ts` (`rangeDates`). T5.4: `components/export/report-document.tsx`, `lib/report-pdf.test.ts`. T5.5: `components/export/pdf.worker.ts`, `components/export/export-form.tsx`. T5.6: `app/(app)/riwayat/ekspor/page.tsx` dan `loading.tsx`, tombol "Ekspor PDF" di `app/(app)/riwayat/(list)/page.tsx`, `components/dashboard/range-tabs.tsx` (path ekspor, `CHOICE` diekspor), `lib/data/readings.ts` (`listReadings` ikut memilih `arm`, `medication_timing`, `note`), `lib/data/profiles.ts` (`weight_updated_at`), `components/profiles/profile-switcher.tsx` (hanya halaman `/edit` yang kembali ke `/riwayat`; sebelumnya `/riwayat/ekspor` juga terlempar), `e2e/ekspor.spec.ts`, `e2e/a11y.spec.ts` (`/riwayat/ekspor`), `package.json` (`@react-pdf/renderer` 4.9.2, sesuai bagian 3).
- **Evidence:** font dari `github.com/tokotype/PlusJakartaSans` commit `18d1cd2f7ea10481919d2f05c1f7064b7307fc26` (`fonts/ttf/` dan `OFL.txt`), sha256 Regular `bd6276d4…78d2`, SemiBold `65dbcedb…cb57d`, Bold `5f5342ef…870f`, OFL `995c7199…8a99`; glyph `≥ − – … · ²` ada (fontkit). Test-first: `lib/chart-geometry.test.ts` dan `lib/report.test.ts` gagal (modul belum ada) lalu lolos. `lib/report-pdf.test.ts` merender PDF 180 pengukuran dengan font asli (7 halaman, judul dan header tabel serta footer berulang, dicek mata dari salinan PDF). `npm run verify` exit 0 (174 unit, `check-bundle: OK`); `npm run test:db` 134 dari 134; `npm run test:e2e` 184 dari 184 (Chromium 360 dan WebKit). Chunk `@react-pdf` hanya dirujuk bootstrap Worker milik `/riwayat/ekspor` (`page_client-reference-manifest`), tidak oleh `/` atau `/catat` (grep `.next`).
- **AC US7 (nama test persis):**
  - Pilih profil dan rentang 7/30/90/dari-sampai; jumlah tampil sebelum unduh: `e2e/ekspor.spec.ts` "the count follows the chosen profile and range before any download".
  - 0 data menonaktifkan tombol + "Tidak ada data di rentang ini.": "0 readings disable the button and say so".
  - Data Pasien, "Tidak diisi", tanggal lahir + umur, berat + tanggal, IMT: `lib/report.test.ts` blok "buildReport: Data Pasien".
  - HBPM pagi/malam/gabungan, jumlah hari dan sesi, status, catatan metode persis: blok "buildReport: Rerata Tensi Rumah (HBPM)".
  - Rentang, tanggal cetak, ringkasan, grafik, tabel dengan kolom obat: blok "buildReport: header, summary, chart and table"; render `lib/report-pdf.test.ts`.
  - Keterangan kategori dan footer tiap halaman: `components/export/report-document.tsx`, dicek mata di PDF contoh.
  - AI tidak masuk PDF: "the report carries no AI analysis".
  - Nama file: `reportFileName` test + e2e "Unduh PDF builds the file in a Worker and downloads it by its PRD name" (Chromium dan WebKit, tanpa pelanggaran CSP).
  - Share sheet: "a phone that can share files gets the share sheet". Error: "a PDF that cannot be built says so and the button works again".
  - 180 pengukuran ≤ 5 s di Android dan cetak hitam-putih: **belum**, T5.7.
- **Decisions / deviations:**
  - PRD v1.3 menang atas teks lama T5.4: keterangan kategori "Kategori: klasifikasi TD klinik, PNPK Hipertensi Dewasa 2026 (Tabel 2, ESC 2024)." (sync rencana versi 4 melewatkan baris ini; T5.4 sudah diperbarui).
  - D17: fallback main thread dibuat lalu dihapus. Bukti: dengan `Worker` dimatikan, Chromium menolak `WebAssembly.instantiate()` (yoga-layout) karena CSP tanpa `'wasm-unsafe-eval'`. Menambah sumber itu melemahkan CSP (aturan 9), sedangkan module Worker jalan di semua browser target. Worker gagal kini menampilkan "PDF gagal dibuat. Coba lagi.". R16 resolved. CSP tidak diubah; `worker-src` tidak perlu (tanpa pelanggaran di kedua browser).
  - PDF hitam-putih: SYS garis penuh titik penuh, DIA putus-putus titik kosong, batas 135/85 titik-titik; legenda berisi kata. Tabel pengukuran mulai di halaman 2, urut terlama dulu (dokter membacanya sebagai log). Tanggal tabel `dd/MM/yyyy` supaya satu baris. Detak tidak teratur tidak ada di daftar kolom PRD, jadi tidak dicetak. Murah diubah; ikut dicek dokter.
  - Rentang dengan 1000 pengukuran atau lebih menonaktifkan unduh, karena query memotong baris diam-diam dan PDF yang kurang data menyesatkan dokter. `range=all` di Ekspor jatuh ke 30 hari (nama file butuh tanggal).
  - Pilih profil di halaman memakai tautan seperti RangeTabs (tanpa JS, tanpa auto-submit); ProfileSwitcher header tetap jalan.
  - Teks baru di luar PRD, untuk ditinjau owner: "Pilih profil dan rentang, lalu unduh PDF untuk dibawa ke dokter.", "Isi PDF", "Atas nama", "PDF dibuat: <nama file>", "PDF gagal dibuat. Coba lagi.", "Rentang ini berisi 1000 pengukuran atau lebih. Persempit rentang untuk membuat PDF."; di PDF: "Riwayat Tensi", "Rentang:", "Dicetak:", "Dihitung dari <n> hari, <n> sesi.", "Grafik SYS dan DIA", "Tiap titik adalah satu sesi (pengukuran berjarak paling lama 10 menit).", "Daftar pengukuran", "Halaman <n> dari <n>", "SYS terendah / tertinggi", "DIA terendah / tertinggi".
- **Delivery Gate antislop (T5.6):** Block 1 PASS: tanpa em dash (grep file baru); 360px dan 320px tanpa overflow, tap target ≥ 48px, cursor, zoom (`e2e/a11y.spec.ts` `/riwayat/ekspor`); axe terang dan gelap tanpa serious/critical; empty (0 data), loading (`loading.tsx`), error (`role="alert"`) ada; click-through lewat e2e: tautan profil -> `?p=` dengan `aria-current`, 7/30/90 -> `?range=`, form tanggal -> `?from=&to=`, "Unduh PDF" -> event download, "Ekspor PDF" di Riwayat -> `/riwayat/ekspor` dengan profil dan rentang; tanpa angka atau klaim karangan. Block 2 PASS: tanpa gradient, glow, badge, ikon baru. Block 3 PASS: dial ENERGY 1 / RHYTHM 1 / MOTION 1 dari DESIGN.md; fokus tombol "Unduh PDF" (satu-satunya tombol primer); motif angka tabular di jumlah pengukuran. Block 4 PASS: komponen dan token yang sudah ada; screenshot 360px terang dan gelap dicek mata.
- **Review:** `ponytail:ponytail-review` 2 temuan, keduanya diperbaiki: tick tanggal grafik PDF berulang untuk rentang di bawah 4 hari (dibuang lewat `Set`, test baru di `lib/chart-geometry.test.ts`); fix ProfileSwitcher diberi e2e "switching profile in the header stays on Ekspor". Setelahnya: lint, typecheck, build exit 0; `e2e/ekspor.spec.ts` 14 dari 14. Exit gate tersisa: T5.7, checklist companion antislop, uji preview deploy. Exit gate fase 4 (uji preview deploy) juga masih terbuka.
- **Next:** owner commit; T5.7 butuh akun uji staging dengan 180 pengukuran dan HP Android kelas menengah.

### 2026-11-29 18:10 · Phase 5 · audit fixes
- **Changed:** `components/dashboard/custom-range-form.tsx` (baru, form tanggal kustom bersama), `app/(app)/riwayat/(list)/page.tsx` dan `app/(app)/riwayat/ekspor/page.tsx` (memakai komponen itu), `lib/bp.ts` (`toBpReading`), `app/(app)/(beranda)/page.tsx` dan `lib/report.ts` (memakai `toBpReading`).
- **Evidence:** `ponytail:ponytail-audit` 2 temuan, keduanya ditangani: (1) form "Dari tanggal / Sampai tanggal" ada dua salinan di Riwayat dan Ekspor; (2) pemetaan baris `readings` ke `BpReading` ada dua salinan di Beranda dan `lib/report.ts`. `npm run verify` exit 0 (175 unit, `check-bundle: OK`); `npx playwright test e2e/ekspor.spec.ts e2e/riwayat.spec.ts e2e/beranda.spec.ts e2e/a11y.spec.ts` 92 dari 92. `test:db` tidak dijalankan ulang (tanpa perubahan database).
- **Decisions / deviations:** refactor murni, tanpa perubahan perilaku atau teks. Tanpa test baru: e2e yang ada (form tanggal kustom di Riwayat dan Ekspor, Beranda, `lib/report.test.ts`) mengujinya dan lolos.
- **Next:** owner commit; T5.7, checklist companion antislop, dan uji preview deploy masih terbuka.

### 2026-11-29 21:50 · T6.1 sampai T6.11 · done (T6.10 lokal; produksi menunggu owner)
- **Changed:** T6.1: `lib/reminders.ts` (`dueDate`) + test. T6.2: `lib/schemas.ts` (`reminderSchema`), `lib/data/reminders.ts`, `lib/actions/reminders.ts`, `tests/db/reminders.test.ts`. T6.3: `app/(app)/pengingat/page.tsx` dan `loading.tsx`, `components/reminders/reminder-list.tsx`, `components/reminders/reminder-form.tsx`, `components/shell/bottom-nav.tsx` (item Pengingat, ikon `Bell`), `e2e/pengingat.spec.ts`, `e2e/a11y.spec.ts` dan `e2e/riwayat.spec.ts` (nav 5 item, `/pengingat`). T6.4: `app/manifest.ts`, `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `public/icons/README.md`, `app/offline/page.tsx`, `app/layout.tsx` (`appleWebApp`, ikon apple). T6.5: `public/sw.js`, `components/shell/sw-register.tsx`, `app/(app)/layout.tsx`, `e2e/pwa.spec.ts`. T6.6: `app/api/push/subscribe/route.ts`, `lib/data/push-subscriptions.ts`, `lib/schemas.ts` (`pushSubscriptionSchema`, `pushUnsubscribeSchema`), `components/reminders/push-permission-banner.tsx`, `tests/db/push.test.ts`. T6.7: `components/reminders/install-guide.tsx`. T6.8: `lib/push.ts` + test, `package.json` (`web-push` 4.0.0, `@types/web-push` 3.6.4, sesuai bagian 3). T6.9: `app/api/cron/reminders/route.ts`, `lib/data/reminder-cron.ts`, `tests/db/cron.test.ts`, `proxy.ts` (path `/api/*` tidak diarahkan ke login; route menjawab 401 sendiri). T6.10: `supabase/migrations/20261129144408_0005_cron.sql`, `supabase/seed.sql` (secret Vault lokal), `README.md` (bagian "Pengingat: push, pg_cron, dan Vault"). T6.11: `components/shell/sign-out-button.tsx`, `app/(app)/akun/page.tsx`, `e2e/akun.spec.ts`. Lain: `vitest.config.ts` (alias `server-only` ke build kosongnya), `e2e/helpers.ts` (`withoutServiceWorker`), `e2e/catat.spec.ts` (dua tes yang memalsukan jawaban server memakai helper itu).
- **Evidence:** Test-first: `lib/reminders.test.ts` dan `lib/push.test.ts` gagal (modul belum ada) lalu lolos. `npm run verify` exit 0 (191 unit, `check-bundle: OK`, 5 nilai secret dicek); `npm run test:db` 161 dari 161; `npm run test:e2e` 218 lolos, 3 skip (tes PushManager tidak jalan di WebKit Playwright), 1 gagal karena locator tes (dua elemen paragraf di status "ditolak" Chromium); locator diperbaiki, `e2e/pengingat.spec.ts` lalu 12 dari 12. Migrasi 0005 diterapkan ke stack lokal dengan `npx supabase migration up` (bukan `db reset`); `net._http_response` lokal: 200 `{"sent":0,"removed":0}` saat `npm run start` jalan. Screenshot 360px terang dan gelap: `docs/evidence/t6-pengingat-*.png`, `t6-reminder-form-dark-360.png`.
- **AC US8 (nama test persis):**
  - Lebih dari 1 pengingat, label, jam, hari, profil opsional: `e2e/pengingat.spec.ts` "Tambah pengingat: validates, saves label, time, days and profile; Escape closes", "empty state: the pagi dan malam button makes 06.00 and 21.00"; `tests/db/reminders.test.ts`.
  - Toggle tersimpan langsung, rollback + pesan: "the switch saves at once, and rolls back with a message when saving fails".
  - Izin hanya setelah tombol: "opening Pengingat asks for no permission; Aktifkan notifikasi asks once and saves this device" (Chromium; Notification dan PushManager dipalsukan).
  - Izin ditolak menampilkan panduan: "denied permission shows how to allow it on Android and iPhone".
  - Tidak terkirim lebih dari sekali per hari lokal: `tests/db/cron.test.ts` "sends a due reminder to every subscription of the owner, once per local day", "two parallel runs send only once".
  - Cron tanpa secret yang benar 401: "401 without, or with a wrong, Bearer, and when CRON_SECRET is empty".
  - 404/410 dihapus: "a gone subscription is deleted, the others stay; disabled and not-due reminders are skipped"; `lib/push.test.ts` "HTTP %i means the subscription is gone".
  - Unit test jendela 10 menit, pergantian hari, filter hari: `lib/reminders.test.ts` (juga `Asia/Makassar`).
  - Notifikasi tiba ≤ 2 menit dengan app tertutup, tap membuka Catat profil yang benar: **belum**, T6.13 di HP nyata.
- **AC US9:** manifest (`e2e/pwa.spec.ts` "the manifest has the fields US9 asks for"); InstallGuide iOS dan Android, tersembunyi saat standalone ("InstallGuide: iPhone steps in Safari, Android steps in Chrome, hidden when installed", WebKit dan Chromium); offline menampilkan `/offline` dan Cache Storage tanpa halaman ber-sesi ("offline, a page opens /offline and Cache Storage holds no session page", kedua browser). Installability DevTools dan install nyata: **belum**, T6.12.
- **Decisions / deviations:**
  - Entry fase 6 belum lolos penuh: exit gate fase 5 (T5.7, uji preview) dan fase 4 (uji preview) masih terbuka, keduanya butuh HP dan deploy. Owner meminta lanjut ke fase 6 (2026-11-29). R4: AC US9 PRD masih menulis "Lighthouse PWA installability"; keputusan D23 (DevTools + install nyata) dipakai sebagai deviasi yang dicatat di sini, sesuai syarat Entry. PRD belum diubah; owner menjalankan `prd-maker` untuk AC US9.
  - Migrasi bernama `0005_cron.sql`, bukan `0002_cron.sql`: nomor 0002 sampai 0004 sudah dipakai fase 2 dan 4. Isi sama dengan rencana. Job tidak mengirim apa pun selama secret Vault `reminders_url` dan `cron_secret` belum ada.
  - Klaim D10 lewat `update ... where id = $1 and (last_sent_date is null or last_sent_date <> <tanggal jadwal>)`. Tanggal klaim adalah tanggal lokal jadwal (pengingat 23.55 yang dicek 00.03 diklaim untuk kemarin), mengikuti T6.1, bukan "tanggal lokal hari ini" di PRD §9 langkah 2. Akun nonaktif tidak dikirimi.
  - Mengubah pengingat tidak mengosongkan `last_sent_date`: ubah label tepat sesudah notifikasi tidak boleh mengirim ulang. Akibatnya jam yang dimajukan ke nanti di hari yang sama baru berbunyi besok. Murah diubah.
  - Cron mengirim ke semua pengingat jatuh tempo sekaligus (`Promise.all`); error selain 404/410 dicatat dengan kode status saja dan subscription lain tetap dikirimi.
  - `/api/push/subscribe`: cek Origin (CSRF, sama dengan `/keluar`) sebelum cek sesi, jadi permintaan tanpa Origin 403, tanpa sesi 401. Endpoint wajib https, panjang dibatasi. Banner mengirim ulang subscription yang sudah ada setiap halaman dibuka (upsert), supaya HP yang berganti akun mengikuti akun yang masuk.
  - Keluar: `unsubscribe()` lokal tetap dijalankan walau DELETE ke server gagal; endpoint yang mati dibalas 410 dan cron menghapus barisnya.
  - Service worker juga menyimpan file `/_next/static/*` yang dirujuk HTML `/offline` saat install, supaya halaman offline punya CSS dan font. Navigasi tidak pernah di-cache. Batas: `Clear-Site-Data: "cache"` saat Keluar bisa menghapus Cache Storage di sebagian browser; setelah itu `/offline` baru tersedia lagi saat worker diperbarui. Belum diuji di HP.
  - WebKit dengan service worker: Back setelah Keluar menampilkan halaman login tetapi address bar tetap `/akun` (Chromium: `/login`). Data akun tidak tampil. Tes `e2e/akun.spec.ts` kini memeriksa isi halaman; perilaku di Safari nyata dicek di T6.12. Selain itu `page.route()` tidak melihat request halaman yang dikendalikan worker di WebKit, jadi tes yang memalsukan jawaban server memakai `withoutServiceWorker`.
  - Ikon PWA: monogram "TK" putih di atas `primary`, dibuat dengan Playwright dari font proyek; placeholder sampai logo disetujui (R-23). `theme_color` `#0B5D59` (`primary`), `background_color` `#F6F3EE` (`bg`).
  - `postgres-pro` dan `owasp-security` tidak dimuat sebagai skill; review dilakukan langsung (klaim atomik, RLS, CSRF, secret di Vault, bearer `timingSafeEqual` atas hash). Review skill penuh ada di exit gate.
  - `.env.local` lokal kini berisi kunci VAPID baru, `VAPID_SUBJECT=mailto:dev@tensikami.invalid`, dan `CRON_SECRET=dev-cron-secret-local-only` (nilai publik di `seed.sql`, hanya stack lokal).
  - Teks baru di luar PRD, untuk ditinjau owner: "Label", "Jam", "Hari", "Profil (opsional)", "Tanpa profil", "Jika dipilih, notifikasi menyebut nama profil dan membuka Catat untuk profil itu.", "Simpan pengingat", "Ubah pengingat", "Hapus pengingat <label>?", "Aktif", "Setiap hari", "Isi label.", "Label maksimal 40 karakter.", "Isi jam, contoh 06.00.", "Pilih minimal satu hari.", "Pengingat tidak ditemukan. Mungkin sudah dihapus.", "Notifikasi di HP ini", "Notifikasi belum aktif di HP ini. Pengingat hanya tiba jika notifikasi diizinkan.", "Notifikasi aktif di HP ini.", "Browser ini belum bisa menerima notifikasi pengingat.", "Izin notifikasi ditolak. Izinkan lagi dari pengaturan, lalu buka ulang halaman ini." + langkah Android dan iPhone, "Notifikasi gagal diaktifkan. Coba lagi.", "Pasang di Layar Utama" + langkah iOS dan Android, halaman offline "Kamu sedang offline", "TensiKami butuh internet untuk membuka data tensi. Sambungkan internet, lalu coba lagi.", "Coba lagi".
- **Delivery Gate antislop (T6.3, T6.6, T6.7, `/offline`):** Block 1 PASS: tanpa em dash di file baru; `/pengingat` 360 dan 320 tanpa overflow, tap target ≥ 48 dan cursor (`e2e/a11y.spec.ts` `/pengingat`), label switch `min-h-12`; axe terang dan gelap tanpa serious/critical; empty (teks PRD + tombol pagi dan malam), loading (`loading.tsx`), error (`role="alert"` + `app/(app)/error.tsx`); click-through lewat e2e: "Tambah pengingat" -> dialog, Escape menutup, simpan kosong -> pesan + fokus ke Label, simpan -> kartu baru; "Tambah pengingat pagi dan malam" -> 2 kartu; switch -> tersimpan, gagal -> kembali + pesan; Ubah -> dialog terisi -> jam baru; Hapus -> ConfirmDialog -> kartu hilang; "Aktifkan notifikasi" -> izin -> "Notifikasi aktif"; nav Pengingat -> `/pengingat` dengan `aria-current`; `/offline` "Coba lagi" -> `/`. Tanpa angka atau klaim karangan; ikon placeholder ditandai. Block 2 PASS: tanpa gradient, glow, badge; ikon `Bell` (DESIGN.md bagian 10), `Plus`, `PencilSimple`, `Trash` sama dengan Profil. Block 3 PASS: dial ENERGY 1 / RHYTHM 1 / MOTION 1; fokus tiap layar tombol primer ("Tambah pengingat" atau "Aktifkan notifikasi"); motif angka tabular di jam (`06.00` besar). Block 4 PASS: kartu dan form sama dengan Profil (RHYTHM 1 disengaja); screenshot 360 terang dan gelap dicek mata. Catatan: status "ditolak" berisi panduan panjang dan mendorong daftar ke bawah; dipilih supaya panduan langsung terbaca, murah diubah ke `<details>`.
- **Review:** `ponytail:ponytail-review`, `owasp-security` + `sentry-security-review` (route cron, route push, service worker), checklist companion antislop, `modern-web-guidance` (`dialog`, `forms`, `performance`): **belum**, bagian exit gate.
- **Next:** owner: (1) commit; (2) isi env VAPID dan `CRON_SECRET` di Vercel Production, deploy; (3) `npx supabase db push --remote` (migrasi 0005); (4) buat 2 secret Vault produksi (README), cek 200 di `net._http_response`; (5) T6.12 install di 1 Android dan 1 iPhone + mode pesawat; (6) T6.13 uji push 3 hari di 2 HP; (7) perbarui AC US9 PRD (R4). Agent: review exit gate fase 6.

### 2026-11-29 22:30 · Phase 6 · review dan audit fixes
- **Changed:** `lib/push.ts` (`timeout: 5000` per kiriman web-push) + test; `components/reminders/push-permission-banner.tsx` (status "unsupported" jika `serviceWorker.ready` tidak selesai dalam 10 s); `lib/log.ts` baru (`unexpected`, `logUnexpected`) dipakai `lib/actions/{auth,profiles,readings,reminders}.ts` dan `app/api/push/subscribe/route.ts`; `lib/auth.ts` (`isSameOrigin`) + test, dipakai `app/keluar/route.ts` dan `app/api/push/subscribe/route.ts`; `proxy.ts` (`/offline` kini lewat proxy sebagai path publik, jadi mendapat CSP nonce; salinan di Cache Storage menyimpan header dan nonce yang cocok); `e2e/pwa.spec.ts` (tes CSP `/offline`).
- **Evidence:** `ponytail:ponytail-review` 3 temuan dan `ponytail:ponytail-audit` 3 temuan (1 sama dengan review), semua ditangani. `npm run verify` exit 0 (196 unit, `check-bundle: OK`); `npm run test:db` 161 dari 161; `npm run test:e2e` 221 lolos, 3 skip (PushManager di WebKit Playwright), 0 gagal.
- **Decisions / deviations:** refactor log dan CSRF tanpa perubahan perilaku atau teks. Cron yang push service-nya lambat kini mencatat `push_failed` setelah 5 s, kiriman lain tetap selesai di bawah `maxDuration` 10 s.
- **Next:** sama dengan entri 21:50 (owner: commit, env Vercel, `db push`, secret Vault, T6.12, T6.13, AC US9 PRD). Agent: review keamanan exit gate fase 6.

### 2026-11-29 22:55 · Phase 6 exit gate · review keamanan
- **Changed:** `lib/schemas.ts` (`pushEndpoint` hanya menerima host push service: `fcm.googleapis.com`, `*.mozilla.com`, `*.push.apple.com`, `*.notify.windows.com`), `tests/db/push.test.ts` (endpoint uji di host FCM, 2 kasus baru ditolak: host internal dan `storage.googleapis.com`), `e2e/akun.spec.ts`, `e2e/pengingat.spec.ts` (endpoint uji di host FCM).
- **Evidence:** `owasp-security`: 1 temuan **Low** (CWE-918 SSRF, A01:2025): user login bisa mendaftarkan endpoint `https://` sembarang, lalu cron (server) mengirim POST ke URL itu tiap pengingat jatuh tempo. Butuh sesi (akun dibuat admin) dan body terenkripsi, jadi defense-in-depth; diperbaiki dengan allowlist host. Tanpa temuan lain: cron membandingkan Bearer lewat hash + `timingSafeEqual`, env kosong 401; klaim `last_sent_date` atomik; route push cek Origin lalu sesi, owner dari sesi; RLS `push_subscriptions` dan `reminders` (profil milik owner) benar; service worker hanya cache `/offline`, ikon, `/_next/static`, tidak pernah navigasi; `notificationclick` hanya same-origin; secret Vault tidak ada di migrasi. `sentry-security-review`: tidak ada temuan high-confidence. `npm run test:db -- tests/db/push.test.ts` 12 dari 12.
- **Decisions / deviations:** allowlist bisa menolak browser dengan push service lain; target PRD hanya Android Chrome dan iOS, jadi diterima. Murah diubah di satu regex. `modern-web-guidance` (`dialog`, `forms`, `performance`) **belum**: perintah `npx modern-web-guidance` ditolak classifier sesi ini (akses jaringan); owner menjalankan atau mengizinkannya.
- **Next:** gate fase 6 tersisa: T6.10 produksi, T6.12, T6.13, `modern-web-guidance`, AC US9 PRD (R4). Owner meminta lanjut ke fase 7 (2026-11-29).

### 2026-11-29 23:00 · T7.1 sampai T7.6 · done (T7.7 menunggu owner)
- **Changed:** T7.1: tanpa migrasi baru; `tests/db/ai-insight.test.ts` blok "ai_consent_at (T7.1)". T7.2: `lib/gemini-input.ts` + test. T7.3: `lib/gemini.ts` + test, `lib/schemas.ts` (`AiInsightContentSchema`, `aiInsightRequestSchema`), `package.json` (`@google/genai` 3.6.1 exact, sesuai bagian 3). T7.4: `app/api/ai/insight/route.ts`, `lib/data/ai-insights.ts`, `lib/ai.ts` (konstanta, teks, `isMinor`, tanpa impor server supaya kartu klien bisa memakainya), `tests/db/ai-insight.test.ts`. T7.5: `components/dashboard/ai-insight-card.tsx`, `app/(app)/(beranda)/page.tsx` (bukan `app/(app)/page.tsx`: Beranda ada di grup `(beranda)`), `e2e/ai.spec.ts`, `e2e/beranda.spec.ts` (urutan kartu kini berakhir "Analisis AI", sesuai PRD §6). T7.6: `components/account/ai-switch.tsx`, `lib/actions/account.ts`, `lib/data/account.ts` (`getAiConsent`, `setAiConsent`), `app/(app)/akun/page.tsx`. Lain: `playwright.config.ts` (`webServer.env.GEMINI_FAKE = "1"`), `app/globals.css` (`cursor: pointer` untuk label yang membungkus switch), `e2e/a11y.spec.ts` (tap target switch diukur di label pembungkusnya, sama dengan checkbox), `README.md` (bagian "Analisis AI: Gemini").
- **Evidence:** Test-first: `lib/gemini-input.test.ts` gagal (modul belum ada) lalu 11 dari 11; `lib/gemini.test.ts` 35 dari 35. `npm run verify` exit 0 (242 unit, lint 0 problem, `check-bundle: OK`); `npm run test:db` 176 dari 176; `npm run test:e2e` 233 lolos, 3 skip (PushManager di WebKit), 0 gagal. `.next/static` tanpa `GoogleGenAI` atau `generativelanguage` (SDK tidak masuk bundle klien). Screenshot 360px: `docs/evidence/t7-ai-{consent,insight}-{light,dark}-360.png`, `t7-akun-ai-{light,dark}-360.png`, dicek mata.
- **AC US6 (nama test persis):**
  - Tombol nonaktif < 5 dengan jumlah: `e2e/ai.spec.ts` "fewer than 5 readings disable the button and say how many there are"; route 422: `tests/db/ai-insight.test.ts` "fewer than 5 readings is 422 with the count".
  - Bagian Ringkasan, Pola, Saran, Kapan ke dokter, Keterbatasan data; label di atas hasil; waktu dan jumlah: "consent, then the analysis shows its label, sections and time; reopening Beranda does not call the AI".
  - Payload berisi umur, jenis kelamin, tinggi, berat, IMT: `lib/gemini-input.test.ts` "age, sex, height, weight and BMI when the profile has them".
  - Payload tanpa nama lengkap, nama panggilan, tanggal lahir, username, catatan: "no %s anywhere in the payload", "only the keys the PRD lists"; route: "success saves model, content, count and range; Gemini sees no name or note" (juga username).
  - Tersimpan dan tampil lagi tanpa memanggil Gemini: e2e yang sama (0 request ke `/api/ai/insight` setelah reload).
  - Permintaan ke-6 per profil per hari 429 "Batas analisis hari ini tercapai.": "the 6th request of the local day for one profile is 429".
  - Respons tidak sesuai schema: error state, tidak ada yang disimpan: `lib/gemini.test.ts` "output that is %s is invalid", `tests/db/ai-insight.test.ts` "an invalid answer is 502 and an unavailable one 503; nothing is saved", e2e "a failed analysis shows the PRD message and keeps the last one".
  - `GEMINI_API_KEY` tidak di bundle: `check:bundle` OK dan grep `.next/static`; DevTools produksi: **belum**, T7.7.
- **Decisions / deviations:**
  - Entry fase 7: gate fase 6 belum lolos penuh (lihat entri 22:55); owner meminta lanjut. R3 dijawab owner: < 18 tahun nonaktif dengan alasan terlihat, tanpa tanggal lahir boleh (umur `null`). R1: PRD §8 dan §14 belum memuat `ai_consent_at` dan keputusan D16; owner memilih mencatatnya di sini dan menjalankan `prd-maker` nanti (bersama R4).
  - T7.1: `ai_consent_at` dan `grant update (... ai_consent_at)` sudah ada di migrasi 0001, jadi tanpa migrasi `0003_ai_consent.sql` dan tanpa perubahan `database.types.ts`.
  - `GEMINI_FAKE` ditolak saat `VERCEL_ENV=production`, bukan `NODE_ENV=production`: e2e berjalan di `next start` yang memasang `NODE_ENV=production`, jadi aturan lama membuat palsu tidak bisa dipakai. Tujuannya (palsu tidak pernah aktif di deploy produksi) tetap; T9 tetap mengecek `GEMINI_FAKE` tidak ada di env Production. Bagian 5.6, 6, dan T7.3 diperbarui.
  - Urutan cek route: Origin (403, CSRF seperti `/api/push/subscribe`), sesi (401), body (400), profil via RLS (404), persetujuan (403), umur < 18 (403), jumlah pengukuran di rentang (422), batas harian dari awal hari lokal zona akun (429), Gemini (503 gagal atau timeout, 502 output tidak valid).
  - Batas 5 per profil per hari tidak atomik (hitung lalu insert): dua permintaan paralel bisa menghasilkan yang ke-6. Tombol kartu nonaktif selama permintaan berjalan. Komentar `shortcut:` di `lib/data/ai-insights.ts`.
  - LLM06: batas per profil, bukan per akun; akun dengan banyak profil berisi ≥ 5 pengukuran bisa memakai kuota lebih banyak. Diterima untuk akun keluarga buatan admin. Output Gemini yang gagal atau tidak valid tidak disimpan dan tidak dihitung ke batas.
  - Rentang yang dikirim = rentang aktif Beranda (7/30/90 hari, default 30). Analisis yang tampil = terbaru per profil, apa pun rentangnya (PRD §9 "Ambil terbaru per profil").
  - LLM01: input hanya angka, tanggal, dan kata tetap; catatan bebas tidak dikirim, jadi tidak ada teks pengguna yang bisa menyisipkan instruksi. LLM10: hasil dirender sebagai teks React biasa dan divalidasi zod (panjang dibatasi) sebelum disimpan. Error Gemini (`ApiError`) dicatat dengan status saja.
  - Isi analisis tersimpan yang tidak lolos `AiInsightContentSchema` saat dibaca dianggap tidak ada (Beranda tidak jatuh).
  - Persetujuan di kartu: Server Action `setAiConsent(true)` lalu POST. Switch Akun memakai teks persetujuan yang sama di bawahnya, jadi menyalakan dari Akun juga persetujuan yang terlihat.
  - Teks baru di luar PRD, untuk ditinjau owner: "Analisis AI" (judul kartu dan label switch), teks persetujuan "Analisis AI mengirim umur, jenis kelamin, tinggi, berat, IMT, dan daftar tensi beserta reratanya (waktu, SYS, DIA, nadi, detak tidak teratur) ke Google Gemini. Nama, tanggal lahir, dan catatan tidak dikirim. Gemini versi gratis dapat memakai data ini untuk meningkatkan produk Google.", "Setuju dan buat analisis", "Membuat analisis…", "Analisis AI hanya untuk profil berumur 18 tahun ke atas.", "Setujui pengiriman data ke Gemini dulu.", "Permintaan tidak valid.", "Tidak ada." (bagian kosong); isi system instruction di `lib/gemini.ts` (ikut ditinjau dokter bersama R37).
- **Delivery Gate antislop (T7.5, T7.6):** Block 1 PASS: tanpa em dash (test `SYSTEM_INSTRUCTION` "no em dash", grep file baru); 360 dan 320 tanpa overflow, tap target ≥ 48 dan cursor (`e2e/a11y.spec.ts` `/` dan `/akun`, switch diukur di label `min-h-12`); axe terang dan gelap tanpa serious/critical; empty (< 5 pengukuran: tombol nonaktif + jumlah; < 18: alasan), loading ("Membuat analisis…", tombol nonaktif), error (`role="alert"`, pesan PRD, analisis lama tetap); click-through lewat e2e: "Setuju dan buat analisis" -> persetujuan tersimpan + hasil tampil; reload -> hasil tersimpan, 0 panggilan; "Buat analisis AI" gagal -> pesan + tombol aktif lagi; switch Akun mati -> `ai_consent_at` null -> Beranda meminta persetujuan; nyala -> terisi. Tanpa angka karangan (contoh mode uji menyebut "mode uji"). Block 2 PASS: tanpa ikon sparkle atau badge "AI"; tanpa gradient, glow. Block 3 PASS: dial ENERGY 1 / RHYTHM 1 / MOTION 1 dari DESIGN.md; fokus kartu = label AI tebal lalu satu tombol primer; kartu sama dengan kartu Beranda lain (RHYTHM 1 disengaja). Block 4 PASS: komponen dan token yang ada (`card`, `btn-primary`, `Switch`); screenshot terang dan gelap dicek mata.
- **Review:** `owasp-security` dengan LLM Top 10 2026 dilakukan saat menulis (lihat Decisions); `sentry-security-review` dan `ponytail:ponytail-review` atas fase 7: **belum**, bagian exit gate.
- **Next:** owner: (1) commit; (2) T7.7: pilih `GEMINI_MODEL` di AI Studio (catat ID dan limit di log), isi `GEMINI_API_KEY` dan `GEMINI_MODEL` di Vercel Production, deploy, 1 analisis dengan profil uji, cek DevTools Sources `AIza`; (3) tinjau teks baru; (4) `prd-maker` untuk R1 dan R4. Agent: review exit gate fase 7.

### 2026-11-30 · Phase 7 · perbaikan audit 1 sampai 3
- **Changed:** `lib/ai.ts` (`AI_ACCOUNT_DAILY_LIMIT = 15`, batas per akun untuk semua profil). `lib/data/ai-insights.ts` (hitung per profil dan per akun sebelum insert; RLS membatasi ke akun ini). `lib/data/account.ts` (`getAccount` di-`cache()`, dipakai `getAccountTimezone` dan `getAiConsent`, jadi satu baca `app_users` per request). `tests/db/ai-insight.test.ts` (tes "many profiles of one account stop at 15 a day"). `e2e/ai.spec.ts` (tes "Akun: a failed save puts the switch back and says so": POST `/akun` dibuat gagal, switch kembali, pesan muncul, `ai_consent_at` tidak berubah).
- **Evidence:** `npm run verify` exit 0 (242 unit, `check-bundle: OK`). `npm run test:db` 177 dari 177. `npx playwright test e2e/ai.spec.ts` 14 dari 14. `npm run build` exit 0. `npm run test:e2e` penuh: 235 lolos, 3 skip (PushManager di WebKit), 0 gagal.
- **Decisions / deviations:** batas 15 per akun adalah angka sementara; sesuaikan dengan limit harian model di T7.7. Perbaikan review (401 memuat ulang halaman) belum punya entri terpisah; tercakup di sini.
- **Next:** owner: (1) commit; (2) T7.7 seperti entri 23:00. Agent: review exit gate fase 7 (`sentry-security-review`, `ponytail:ponytail-review`).

### 2026-11-30 · T7.7 · model dipilih (menunggu uji owner)
- **Changed:** tidak ada kode. Owner memilih `GEMINI_MODEL=gemini-3.5-flash-lite` (ID model dari AI Studio, cek ejaannya di Vercel sebelum deploy).
- **Evidence:** AI Studio, project "TensiKami Free", 28 hari, Free tier: Gemini 3.5 Flash Lite RPM 15, TPM 250K, RPD 500. Flash (3.8, 3.6, 3, 2.5): RPM 5, TPM 250K, RPD 20. Batas aplikasi: 5 per profil dan 15 per akun per hari.
- **Decisions / deviations:** Flash dengan RPD 20 tidak dipilih karena kuota project habis oleh satu akun. Kualitas Lite belum diuji; cek di analisis uji. Jika kurang bagus, pindah ke Flash dan turunkan batas per akun ke 5.
- **Next:** owner: (1) isi `GEMINI_API_KEY` dan `GEMINI_MODEL` di Vercel Production, deploy; (2) 1 analisis dengan profil uji, cek DevTools Sources `AIza`; (3) catat hasil dan kualitas di log.

### 2026-11-30 · T8.1 sampai T8.7 · done
- **Changed:** T8.1: `data/common-passwords.txt` (SecLists `Passwords/Common-Credentials/10k-most-common.txt` @ `913b327317496d062bcc7cace524aaad8a693be2`, 3000 baris teratas, baris 1 komentar sumber + MIT), `lib/password.ts` (`isCommonPassword`, case-insensitive, `server-only`), `lib/schemas.ts` (`changePasswordSchema`, `adminCreateUserSchema`, `adminResetPasswordSchema`), `lib/password.test.ts`, `next.config.ts` (`outputFileTracingIncludes` untuk file blocklist). T8.2: `lib/data/auth.ts` (`changePassword`, `PASSWORD_ERRORS`), `lib/actions/auth.ts`, `tests/db/password.test.ts`. T8.3: `components/auth/change-password-form.tsx`, `app/(auth)/ganti-password/page.tsx`, `app/(app)/layout.tsx` (redirect), `app/(app)/akun/page.tsx` (form biasa + tautan Admin), `lib/data/account.ts` (`getMustChangePassword`, `getIsAdmin`), `e2e/ganti-password.spec.ts`. T8.4: `lib/auth-guards.ts` (`requireAdmin`), `lib/data/admin.ts` (`isAdmin` lewat `rpc("is_admin")`). T8.5 dan T8.6: `lib/data/admin.ts` (`listUsers`, `createUser`, `resetPassword`, `setActive`), `lib/actions/admin.ts`, `tests/db/admin.test.ts`. T8.7: `app/(app)/admin/page.tsx`, `components/admin/{admin-user-table,admin-create-user-form,admin-reset-password-dialog,temp-password-field}.tsx`, `e2e/admin.spec.ts`, `e2e/a11y.spec.ts` (`/admin` + dialog, `/ganti-password`). Lain: `tests/db/helpers.ts` (`createTestUser` kini menulis `must_change_password: false` seperti seed, opsi `{ mustChangePassword }`).
- **Evidence:** Test-first: `lib/password.test.ts` gagal (modul belum ada) lalu 14 dari 14. `npm run verify` exit 0 (255 unit, lint 0, `check-bundle: OK`); `npm run test:db` 195 dari 195 (`password.test.ts` 5, `admin.test.ts` 13); `npm run test:e2e` 247 lolos, 3 skip (PushManager di WebKit), 0 gagal. `.next/server/app/**/page.js.nft.json` memuat `data/common-passwords.txt`. Screenshot 360px: `docs/evidence/t8-{admin,admin-create,akun}-{light,dark}-360.png`, dicek mata.
- **AC US10 (nama test persis):**
  - Dialihkan ke `/ganti-password` sebelum halaman lain: `e2e/ganti-password.spec.ts` "a temporary password opens only /ganti-password until it is changed".
  - ≥ 8, berbeda dari lama, konfirmasi sama: `lib/password.test.ts` "refuses fewer than 8 characters", "refuses the old password as the new one", "refuses a confirmation that does not match"; e2e yang sama (pesan tampil).
  - Flag di-reset dan masuk Beranda: `tests/db/password.test.ts` "the right old password changes it and clears must_change_password"; e2e yang sama (URL `/`, `/riwayat` terbuka).
- **AC US11 (nama test persis):**
  - `/admin` hanya admin, user biasa 404: `e2e/admin.spec.ts` "a user who is not admin gets 404 at /admin and no Admin link" (status 404); `tests/db/admin.test.ts` "only an active admin is admin".
  - Buat akun (username unik dan pola, nama tampilan, sementara ≥ 8, duplikat error): "creates a user who must change the password, with a default profile", "a taken username is refused and no second Auth user is left", `lib/password.test.ts` "admin schemas (US11)"; e2e "admin creates, resets and disables an account".
  - Reset mengatur sementara baru + flag: "sets a new temporary password and must_change_password".
  - Nonaktifkan memblokir login berikutnya, sesi ditolak saat refresh: "disabling refuses the next login with the PRD message and the refresh token" (`refreshSession` menghasilkan `user_banned`).
  - Admin tidak bisa melihat profil atau pengukuran akun lain: halaman hanya memakai `listUsers` (kolom `app_users`; test "an admin sees every account; a user sees only their own" mengecek kolomnya); RLS lama di `tests/db/rls.test.ts`.
  - Admin tidak bisa menonaktifkan dirinya: "an admin cannot disable their own account"; UI tanpa tombol Nonaktifkan di kartu sendiri (e2e).
  - `SUPABASE_SECRET_KEY` hanya di `lib/supabase/admin.ts`: tidak berubah; aksi memakai `createAdminClient()`.
- **Decisions / deviations:**
  - T8.7: daftar kartu (`<ul>`), bukan `<table>`: 4 kolom tidak muat di 360px tanpa scroll horizontal. Bentuk sama dengan Pengingat dan Profil (RHYTHM 1). Isi kartu: nama tampilan, username, peran Admin, status, "Belum ganti password sementara".
  - `/admin` tanpa `loading.tsx`: dengan Suspense, `notFound()` terjadi setelah streaming dimulai dan status jadi 200. Tanpa itu status 404 asli (PRD "mendapat 404"). Halaman hanya 1 query.
  - `requireAdmin` memakai `is_admin()` yang sudah ada (role + `is_active` dari sesi user), dipanggil di halaman dan di awal tiap aksi, di luar `try`.
  - Password baru dan sementara maksimal 72 karakter (batas bcrypt Supabase Auth); pesan "Password maksimal 72 karakter.".
  - Cek password lama: client terpisah tanpa sesi tersimpan, lalu `signOut({ scope: "local" })` supaya sesi cek dihapus tanpa mengeluarkan sesi user (default `global` akan mengeluarkannya). Cek password lama tidak ikut throttle D20: butuh sesi yang sudah login; rate limit Supabase tetap berlaku.
  - Supabase "Secure password change" mati di lokal (`supabase/config.jsonc` `secure_password_change: false`). Produksi: **owner cek** di Dashboard Auth > Providers > Email.
  - Reset password dan nonaktifkan tidak mencabut access token yang masih berlaku (maks 1 jam); nonaktifkan menolak refresh, sesuai PRD.
  - Password sementara di form admin `type="text"` + `autocomplete="off"`: admin harus membacakannya ke pemilik akun.
  - Halaman 404 untuk non-admin memakai `app/(app)/not-found.tsx` yang teksnya menyebut pengukuran; tidak diubah.
  - Teks baru di luar PRD, untuk ditinjau owner: "Ganti password", "Password kamu masih password sementara dari admin. Buat password baru sebelum mulai mencatat.", "Password lama", "Password baru", "Ulangi password baru", "Minimal 8 karakter.", "Simpan password baru", "Password diganti.", "Isi password lama.", "Password minimal 8 karakter.", "Password maksimal 72 karakter.", "Password baru harus berbeda dari password lama.", "Konfirmasi password tidak sama.", "Password lama salah.", "Password ini terlalu umum. Pilih password lain.", "Gagal mengganti password. Coba lagi.", "Admin", "Buat akun", "Nama tampilan", "Juga menjadi nama profil pertama akun ini.", "3 sampai 20 karakter: huruf kecil, angka, atau _. Dipakai untuk masuk.", "Username 3 sampai 20 karakter: huruf kecil, angka, atau _.", "Isi nama tampilan.", "Nama tampilan maksimal 30 karakter.", "Password sementara", "Minimal 8 karakter. Pemilik akun wajib menggantinya saat pertama masuk.", "Akun <username> dibuat.", "Reset password <nama>", "Password lama <username> langsung tidak berlaku. Berikan password sementara ini kepadanya.", "Simpan password sementara", "Password sementara <username> disimpan.", "Nonaktifkan <username>?", "Akun ini tidak bisa masuk sampai diaktifkan lagi. Data tensinya tetap tersimpan.", "Aktifkan <username>?", "Akun ini bisa masuk lagi dengan password terakhirnya.", "Akun <username> diaktifkan." / "dinonaktifkan.", "(kamu)", "Belum ganti password sementara", "Kamu tidak bisa menonaktifkan akunmu sendiri.", "Akun tidak ditemukan. Muat ulang halaman.", "Gagal membuat akun. Coba lagi.", "Gagal mereset password. Coba lagi.".
- **Delivery Gate antislop (T8.3, T8.7):** Block 1 PASS: tanpa em dash di file baru (grep); `/admin` dan `/ganti-password` 360 dan 320 tanpa overflow, tap target ≥ 48 dan cursor (`e2e/a11y.spec.ts`); axe terang dan gelap tanpa serious/critical, termasuk dialog Buat akun; empty: daftar akun selalu berisi admin sendiri, jadi tidak ada state kosong; loading: tombol "Menyimpan…" nonaktif, `/admin` tanpa skeleton (lihat Decisions); error: `role="alert"` + `FieldError` dengan ikon, bukan warna saja; click-through lewat e2e: "Buat akun" -> dialog, Escape menutup, kosong -> pesan + fokus Username, username dipakai -> pesan + fokus, sukses -> toast + kartu baru; "Reset password" -> dialog, password umum -> pesan, sukses -> toast; "Nonaktifkan" -> ConfirmDialog -> status Nonaktif + tombol Aktifkan; Akun "Admin" -> `/admin`; form ganti password: kosong, konfirmasi beda, umum, lama salah (fokus ke Password lama), sukses -> Beranda; Akun: sukses -> toast + form kosong. "Keluar" di `/ganti-password` memakai `SignOutButton` yang sudah diuji. Tanpa angka atau klaim karangan. Block 2 PASS: ikon `Key`, `UserMinus`, `UserPlus`, `Plus` dari Phosphor (set yang sama dengan halaman lain), relevan dengan aksinya; tanpa gradient, glow, badge. Block 3 PASS: dial ENERGY 1 / RHYTHM 1 / MOTION 1 dari DESIGN.md; fokus layar = tombol primer ("Buat akun", "Simpan password baru"). Block 4 PASS: komponen dan token yang ada (`card`, `btn`, `input`, `dialog`, `ConfirmDialog`, `FieldError`); screenshot terang dan gelap dicek mata.
- **Review:** `owasp-security` + `sentry-security-review` atas aksi admin dan ganti password, `ponytail:ponytail-review`, checklist companion antislop, `modern-web-guidance` (`forms`, `dialog`): **belum**, bagian exit gate.
- **Next:** owner: (1) commit; (2) cek "Secure password change" mati di Supabase produksi; (3) tinjau teks baru; (4) exit gate preview deploy: admin membuat akun, user login dengan password sementara, dipaksa ganti, admin menonaktifkan, login berikutnya ditolak. Agent: review exit gate fase 8.

### 2026-11-30 · T8B.1 sampai T8B.4 · done (exit gate fase 8B menunggu owner)
- **Changed:** T8B.1: `lib/panduan-content.ts` (7 topik Cara pakai, 7 topik Rujukan klinis dengan sumber dokumen, bab, halaman, `MEASUREMENT_STEPS`, `CATEGORY_ROWS`, `PANDUAN_CLOSING`), `lib/panduan-content.test.ts`, `lib/bp.ts` (`IGD_WARNING_TITLE`, `IGD_WARNING_TEXT`), `components/readings/igd-warning.tsx` (memakai konstanta), `components/readings/measurement-guide.tsx` (impor `MEASUREMENT_STEPS`). T8B.2: `components/panduan/guide-section.tsx`, `guide-link.tsx`, `components/readings/category-fills.ts` (warna kategori dipakai chip dan tabel). T8B.3: `app/(app)/panduan/page.tsx`, `e2e/panduan.spec.ts`, `e2e/a11y.spec.ts` (+`/panduan`). T8B.4: `app/(app)/akun/page.tsx`, `bp-category-chip.tsx`, `home-bp-card.tsx`, `measurement-guide.tsx`, `e2e/akun.spec.ts`.
- **Evidence:** test-first: `lib/panduan-content.test.ts` gagal (modul belum ada), lalu lolos. `npm run verify` exit 0 (286 unit, lint 0, `check-bundle: OK`). `npm run test:e2e` penuh: 275 lolos, 3 skip (PushManager WebKit), 0 gagal; satu kali timeout login WebKit di `panduan.spec.ts` (stall request Laptop B), lolos 18 dari 18 pada ulangan. Setelah perubahan tabel: 161 lolos, 1 skip pada spec panduan, a11y, akun, catat, beranda. `test:db` tidak dijalankan (tanpa perubahan DB). Screenshot: `docs/evidence/t8b-panduan-{light,dark}-360.png`, dicek mata.
- **Decisions / deviations:** (1) Fase 8B dimulai atas permintaan owner sebelum exit gate fase 8 lengkap (review keamanan dan deploy fase 8 masih terbuka); Entry fase 8B mengizinkan pemajuan oleh owner. (2) `IGD_WARNING_TEXT` dipindah ke `lib/bp.ts` supaya Panduan "Kapan ke dokter" dan dialog IGD satu sumber (teks persis sama, tidak berubah). (3) Tabel kategori memakai swatch warna + label, bukan pil penuh: pil "Hipertensi derajat 1" pecah dua baris di 360px. (4) Nomor halaman sumber topik "Yang tidak dibahas": Tabel 5 hal. 13, Tabel 17 hal. 32, Bab III D.8.a hal. 44 dipetakan dari ekstraksi teks PDF PNPK; **owner cek** terhadap PDF. (5) Topik "Tentang rujukan" menyebut "Diktum KEDUA, hal. 2" (kedudukan PNPK sebagai pedoman); owner cek. (6) Topik Gaya hidup memakai angka PNPK A6 (olahraga 30 sampai 60 menit, bukan 30 menit PERHI); alkohol dari PERHI Bab 11.1.
- **Teks baru di luar PRD, untuk ditinjau owner:** seluruh isi `lib/panduan-content.ts` (bagian A dan B), "Daftar isi", "Sumber", "Pelajari" (aria-label "Pelajari <topik> di Panduan"), "Panduan" di Akun.
- **Review:** `ponytail:ponytail-review`, antislop Delivery Gate formal, `modern-web-guidance` (`accessibility`), tinjauan dokter (T9.7), owner membandingkan 3 angka dengan PDF PNPK: **belum**, bagian exit gate.
- **Next:** owner: (1) commit; (2) baca seluruh teks Panduan, cek 3 angka (kategori, 135/85, 3 hari) dan nomor halaman butir 4 dan 5; (3) deploy, buka `/panduan` di HP 360px dari Akun, klik tiga "Pelajari". Agent: review exit gate fase 8B.

### 2026-12-01 · Audit repo · perbaikan temuan 1, 2, 4 (3 menunggu owner)
- **Changed:** (1) `supabase/migrations/20261201000000_0006_disabled_accounts.sql` (`is_active_user()`, policy restrictive di `profiles`, `readings`, `reminders`, `push_subscriptions`, `ai_insights`, update `app_users`), `lib/data/account.ts` (`getIsActive`), `app/(app)/layout.tsx` (akun nonaktif hanya melihat pesan + Keluar), `tests/db/disabled.test.ts`, `e2e/disabled.spec.ts`. (2) `lib/data/auth.ts` (`recordAttempt`, `clearAttempts` dipakai login dan ganti password; kunci `password:<userId>`), `tests/db/password.test.ts`. (4) Development Log dipindah ke `.claude/docs/devplan/devlog-tensikami.md`; rujukan di rencana diperbarui.
- **Evidence:** test-first: 3 test baru gagal, lalu lolos. `npm run verify` exit 0; `npm run test:db` 203 dari 203; `npm run test:e2e` 277 lolos, 3 skip, 0 gagal. Migrasi diterapkan di stack lokal saja.
- **Decisions / deviations:** Cron pengingat (secret key) tetap bisa mengirim push ke akun nonaktif: di luar temuan ini. Teks baru: "Terlalu banyak percobaan. Coba lagi dalam 15 menit."
- **Next:** owner: (1) commit; (2) terapkan migrasi 0006 ke produksi sebelum atau bersama deploy; (3) cek "Secure password change" mati di Dashboard Supabase produksi (temuan 3).

### 2026-12-01 · Audit repo · temuan 3 dicek (konfirmasi owner)
- **Changed:** Supabase produksi, Authentication, Sign In / Providers, Email: "Minimum password length" 6 menjadi 8 (diubah owner). Tidak ada perubahan kode.
- **Evidence:** screenshot owner sebelum perubahan: "Secure password change" mati (sama dengan lokal `secure_password_change: false`), "Require current password when updating" mati, "Prevent use of leaked passwords" mati, "Minimum password length" 6. Nilai 8 sesudahnya dari laporan owner, tidak dicek agent.
- **Decisions / deviations:** "Prevent use of leaked passwords" butuh paket Pro, tetap mati (Stage 1 gratis); blocklist `data/common-passwords.txt` tetap dipakai. Aplikasi memverifikasi password lama sendiri, jadi "Require current password when updating" tidak diperlukan.
- **Next:** owner: commit, lalu terapkan migrasi 0006 ke produksi.

### 2026-12-04 · Repo GitHub diganti nama menjadi TensiKami
- **Changed:** Owner mengganti nama repo GitHub `Tensiku` menjadi `TensiKami`. Remote `origin` diarahkan ke `https://github.com/syakirarif/TensiKami.git`. Tidak ada perubahan kode; folder lokal, project Supabase remote, dan project Vercel tidak berubah.
- **Evidence:** `git remote -v` menunjuk URL baru; `git ls-remote --heads origin` mengembalikan `refs/heads/main` pada commit `3c16f8d` (repo baru bisa dijangkau). Grep: tidak ada URL repo lama di file project.
- **Decisions / deviations:** Entri log dan PRD sebelum ini tetap memakai nama lama (riwayat, tidak diedit). Koneksi GitHub ke Vercel mengikuti nama repo baru; owner cek di dashboard Vercel bahwa commit berikutnya tetap masuk.
- **Next:** owner: (1) commit entri ini; (2) cek dashboard Vercel, project `TensiKami`, integrasi Git menunjuk repo baru.

### 2026-12-05 · Plan · CR navigasi Pengaturan/Panduan (dokumen)
- **Changed:** `.claude/docs/prd/prd-tensikami.md` (Draft v1.4: §6 Navigasi, Key Screens, §7 BottomNav + SettingsMenu, §13 US8, US9, US12 dan blok CR 2026-12-05, §14 resolved). `DESIGN.md` (§4 halaman Pengaturan, §10 ikon Panduan `BookOpen`, Pengaturan `Gear`, Pengingat `Bell`). `.claude/docs/devplan/devplan-tensikami.md` (Plan version 5: D24, D30, D33 baru, 5.3 Navigasi, Fase 8C dengan T8C.1 sampai T8C.4 dan exit gate, traceability US8/US9/US12 + baris CR, R39 resolved).
- **Evidence:** dokumen saja; tidak ada kode atau test yang dijalankan. Keputusan route dari owner: `/pengaturan` dan `/pengaturan/pengingat`, sedangkan `/akun` dan `/pengingat` dialihkan permanen.
- **Decisions / deviations:** tab Akun menjadi Pengaturan, Pengingat menjadi subhalaman Pengaturan tanpa item nav, tab Pengingat menjadi Panduan. Bottom nav tetap 5 item: Beranda, Riwayat, Catat, Panduan, Pengaturan. Implementasi belum dikerjakan.
- **Next:** T8C.1, menunggu owner menyetujui dokumen dan urutan pengerjaan.

### 2026-12-05 01:27 · T8C.1 sampai T8C.4 · done (exit gate menunggu owner)
- **Changed:** route baru `app/(app)/pengaturan/page.tsx` dan `app/(app)/pengaturan/pengingat/{page,loading}.tsx` (menggantikan `akun` dan `pengingat`), `components/settings/settings-menu.tsx` (baru), `components/shell/bottom-nav.tsx` (Panduan `BookOpen`, Pengaturan `Gear`), `next.config.ts` (`redirects` permanen `/akun` dan `/pengingat`), `lib/actions/reminders.ts` (`revalidatePath` route baru), teks `lib/panduan-content.ts` dan komentar route lama. Test: `e2e/pengaturan.spec.ts` (baru, menggantikan `e2e/akun.spec.ts`), `e2e/{a11y,ai,admin,disabled,ganti-password,login,pengingat,profil,pwa,riwayat}.spec.ts`.
- **Evidence:** `npx next typegen`; `npm run verify` exit 0 (lint, typecheck, format, 286 unit, build, `check-bundle: OK` 7 pola). `npm run test:e2e` penuh: 281 lolos, 3 skip (PushManager WebKit), 0 gagal. Test route baru membuktikan `/akun` dan `/pengingat` membalas 308 dan mempertahankan query; bottom nav 5 item; Pengaturan tetap aktif di `/pengaturan/pengingat`; axe 0 serious/critical di kedua tema.
- **Decisions / deviations:** Pengaturan memakai satu baris menu per tujuan (Pengingat, Profil, Admin) di `<nav aria-label="Menu Pengaturan">`; tema, Analisis AI, ganti password, dan keluar tetap sebagai kartu terpisah. Tautan Panduan di halaman dihapus karena sudah menjadi item nav. Tidak ada dependency baru.
- **Next:** owner: (1) commit; (2) click-through di HP untuk exit gate; (3) review teks Panduan yang berubah ("dari Pengaturan"). Agent: menunggu review exit gate fase 8C.

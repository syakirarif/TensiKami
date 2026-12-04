# Development Plan: TensiKami

PRD: [prd-tensikami.md](../prd/prd-tensikami.md) (Draft v1.4, 2026-11-26, diperbarui 2026-12-05) · Plan version: 5 · Created: 2026-11-27 · Language: Bahasa Indonesia

---

## 0. How to use this plan (AI agents)

1. Urutan baca: rencana ini, lalu bagian PRD yang dirujuk task, lalu kode yang disentuh task.
2. Kerjakan satu task sekali jalan, sesuai urutan rencana. Tandai `[~]` saat mulai, `[x]` saat Verify lolos, `[!]` saat terblokir (alasan ditulis di log).
3. Sebelum task: muat setiap skill di baris `Skills:` task itu. `react-expert` ada di `~/.claude/skills/react-expert/SKILL.md`; jika Skill tool tidak mendaftarnya, baca file itu langsung.
4. Setelah task: jalankan Verify, lalu tambahkan entri Development Log (bagian 11, file [devlog-tensikami.md](devlog-tensikami.md)) berisi bukti.
5. Jangan mulai fase N+1 sebelum exit gate fase N lolos dan tercatat di log.
6. PRD menentukan apa yang dibangun. Jika PRD dan rencana ini bertentangan, atau PRD ambigu, berhenti dan tanya owner. Jangan menebak.
7. Deviasi hanya boleh jika dicatat: apa yang berubah, kenapa, dan bagian rencana mana yang diperbarui.
8. Jangan menambah dependency yang tidak ada di bagian 3 tanpa mencatat alasan dan memperbarui bagian 3.
9. Jangan melemahkan aturan keamanan, policy RLS, validasi, atau test supaya task lolos.
10. Git: ikuti `~/.claude/CLAUDE.md`. Owner yang menjalankan perintah Git yang mengubah history, branch, atau index (`commit`, `push`, `checkout -b`, `add`, `rebase`). Agent hanya boleh perintah Git read-only (`status`, `diff`, `log`) dan meminta owner commit di akhir task. Rencana ini tidak pernah mengesampingkan aturan itu.
11. Mesin: Windows Laptop B (pribadi). Docker, Supabase CLI lokal, dan perangkat Android boleh dipakai. Perintah di rencana ini jalan di PowerShell atau Git Bash; di PowerShell 5.1 pakai `;` bukan `&&`.
12. Hanya layanan gratis tanpa metode pembayaran (Stage 1). Jangan mengaktifkan billing di Google AI Studio, Supabase, atau Vercel.
13. Antislop: preferensi global `%APPDATA%\antislop\settings.json` berisi `"mode": "during"`. Sebelum edit UI pertama di sesi baru, umumkan `antislop active: during (global preference).` Setiap task UI ditutup dengan Delivery Gate antislop (laporan PASS/FAIL dengan bukti).
14. Jangan pernah menempel nilai secret (`SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`, password) ke chat, log, test snapshot, atau commit.
15. Teks UI: pakai teks persis dari PRD jika PRD memberikannya. Teks baru melewati `antislop-copywriting`. Tanpa em dash.

---

## 1. Summary

- TensiKami adalah PWA berbahasa Indonesia untuk mencatat tensi (SYS, DIA, PULSE, waktu) beberapa anggota keluarga dalam satu akun.
- Dasbor menampilkan grafik, rerata tensi rumah (HBPM) sesuai PNPK Hipertensi Dewasa 2026 (dilengkapi Konsensus PERHI 2021), dan analisis Gemini on-demand berlabel "Dibuat oleh AI".
- Riwayat bisa diekspor ke PDF untuk dokter. Pengingat ukur dikirim sebagai Web Push lewat pg_cron Supabase.
- Halaman Panduan statis (`/panduan`, US12) menjelaskan cara memakai aplikasi dan meringkas rujukan klinis (PNPK 2026, PERHI 2021) dengan sumber tabel atau bab dan halaman.
- Stack: Next.js 16.4 + Supabase Free + Vercel Hobby, Node.js 26 LTS. Akun dibuat admin, tanpa pendaftaran publik. RLS di semua tabel.

**Kenapa urutan fase ini:** mengikuti PRD §15 Next steps langkah 4 (US1 sampai US5, lalu US7, lalu US8 dan US9, lalu US6, lalu US10 dan US11; US12 Panduan ditambahkan di plan versi 2 sebagai fase 8B, sesudah semua fitur yang dijelaskannya ada dan sebelum Hardening). Fase 0 membangun fondasi yang dipakai semua fase: skema dengan RLS, tooling, CI, arah desain, dan deploy. Admin pertama dibuat lewat seed lokal dan bootstrap SQL di produksi (PRD §12 `seed.sql`), jadi halaman admin aman dibangun terakhir.

| Phase | Goal | User stories | Size (tasks S/M) | Exit gate |
|---|---|---|---|---|
| 0 | Fondasi: tooling, gerbang lokal, skema + RLS, DESIGN.md, deploy preview | prasyarat semua | 9 S / 6 M | `npm run verify` + RLS test 2 user + DESIGN.md disetujui + preview 200 |
| 1 | Login, sesi, keluar, tema | US1 | 3 S / 5 M | AC US1 + CSP nonce + axe 0 serius |
| 2 | Catat dan riwayat pengukuran | US2, US3 | 7 S / 6 M | AC US2, US3 + alur catat ≤ 20 s di HP |
| 3 | Profil keluarga dan pemilih profil | US4 | 2 S / 3 M | AC US4 |
| 4 | Klasifikasi PNPK 2026, lalu dasbor: grafik, HBPM, ringkasan | US2, US5 | 2 S / 4 M | AC US5 + grafik 360px tanpa scroll horizontal |
| 5 | Ekspor PDF | US7 | 3 S / 4 M | AC US7 + 180 pengukuran ≤ 5 s di Android |
| 6 | Pengingat push dan PWA | US8, US9 | 7 S / 6 M | AC US8, US9 + uji push 3 hari di 2 HP |
| 7 | Analisis AI Gemini | US6 | 4 S / 3 M | AC US6 + payload test + key tidak di bundle |
| 8 | Ganti password dan admin | US10, US11 | 2 S / 5 M | AC US10, US11 |
| 8B | Panduan: cara pakai dan rujukan klinis | US12 | 2 S / 2 M | AC US12 + isi tanpa kata terlarang (unit test) + 360px tanpa scroll horizontal |
| 9 | Hardening & Release | semua | 5 S / 4 M | review keamanan, audit a11y, ukur performa, backup/restore, rilis |

---

## 2. Architecture & Key Decisions

```mermaid
flowchart LR
  subgraph HP["HP / browser: tidak dipercaya"]
    UI["Halaman Next.js + client components"]
    SW["public/sw.js"]
    WK["PDF Web Worker"]
  end
  subgraph VC["Vercel Hobby, region sin1: dipercaya"]
    PX["proxy.ts: refresh sesi, guard, CSP nonce"]
    SA["Server Components + Server Actions"]
    RAI["POST /api/ai/insight"]
    RPS["POST, DELETE /api/push/subscribe"]
    RCR["POST /api/cron/reminders"]
  end
  subgraph SB["Supabase Free, Singapura"]
    AU["Auth, sign-up mati"]
    DB[("Postgres + RLS")]
    CR["pg_cron + pg_net + Vault"]
  end
  GM["Gemini API free tier"]
  PS["Push service: FCM, APNs, Mozilla"]
  UI -->|"cookie sesi HttpOnly"| PX --> SA
  SA -->|"publishable key + JWT user, RLS berlaku"| DB
  SA --> AU
  UI --> RAI
  UI --> RPS
  RAI -->|"data minimum tanpa identitas"| GM
  CR -->|"Bearer CRON_SECRET tiap menit"| RCR
  RCR -->|"secret key, bypass RLS, server-only"| DB
  RCR -->|"VAPID, payload terenkripsi"| PS --> SW
  UI -.->|"render PDF di perangkat"| WK
```

Batas kepercayaan:
- Browser ke Vercel: semua input divalidasi zod di server. Sesi di cookie HttpOnly.
- Vercel ke Supabase dengan sesi user: RLS berlaku. Dengan secret key: hanya `lib/supabase/admin.ts` (`import 'server-only'`), dipakai cron, login throttle, dan aksi admin.
- pg_cron ke Vercel: hanya dengan `Authorization: Bearer <CRON_SECRET>`.
- Vercel ke Gemini: hanya field yang diizinkan di 5.1.
- Vercel ke push service: payload terenkripsi (Web Push), isi label + nama panggilan.

| ID | Decision | Reason | PRD ref | Rejected alternative |
|---|---|---|---|---|
| D1 | Next.js 16.4.6 App Router, Node.js 26 LTS (26.x di Vercel) | 16.x Active LTS; Vercel default 26.x; mesin lokal sudah v26.13.1 | §11 | Node 24 (Maintenance LTS sejak 2026-10-20) |
| D2 | TypeScript 6.0.3, bukan 7.0.2 | typescript-eslint 8.74.0 peer `typescript >=4.8.4 <6.1.0`; dipilih owner 2026-11-27 | §11 | TS 7.0.2 + Biome 2.6.9 |
| D3 | ESLint 9.39.5 + eslint-config-next 16.4.6 | `npm install --dry-run` bersih; ESLint 10 memicu peer override di jsx-a11y, react, import | §11 | ESLint 10.15.0 |
| D4 | Tidak ada Supabase client di browser. Semua akses DB lewat Server Components, Server Actions, Route Handlers. Cookie sesi di-set `HttpOnly; Secure; SameSite=Lax` | XSS tidak bisa mencuri token; permukaan serangan lebih kecil; PRD §9 sudah menaruh semua operasi di server | §9, §12 | `lib/supabase/client.ts` dari PRD §12 |
| D5 | Cek identitas dengan `supabase.auth.getClaims()` di `proxy.ts` dan server code. Tidak pernah memakai `getSession()` di server | Panduan resmi Supabase SSR Next.js | §10 | `getSession()` |
| D6 | Logika DB di `lib/data/*.ts` (fungsi menerima Supabase client sebagai parameter). Server Actions dan Route Handlers hanya parse input, ambil client, panggil `lib/data`, `revalidatePath` | Logika bisa diuji di `tests/db` tanpa runtime Next.js | §12 | Logika langsung di Server Action |
| D7 | `app_users`: `revoke update` dari `authenticated`, lalu `grant update (display_name, timezone, ai_consent_at)` | RLS tidak membatasi kolom; `role`, `is_active`, `must_change_password` hanya lewat secret key | §8 RLS | Trigger pengecek kolom |
| D8 | Sesi pengukuran = pengukuran pada profil yang sama ≤ 10 menit dari pengukuran pertama sesi. Periode sesi = periode pengukuran pertama | Batas sesi tegas dan deterministik; uji 10 vs 11 menit di PRD | §6 Sesi | Rantai jarak antar pengukuran berurutan |
| D9 | Rerata HBPM hanya dari sesi `pagi` dan `malam`; sesi `lainnya` tidak dihitung. Rerata dibulatkan ke mmHg bulat (setengah ke atas); status dihitung dari nilai yang ditampilkan | PNPK hal. 21 dan PERHI Bab 5: pagi dan malam; angka dan status tidak boleh bertentangan | §6 HBPM | Memakai semua periode; membandingkan nilai belum dibulatkan |
| D10 | Pengingat diklaim sebelum dikirim: `update reminders set last_sent_date = <tanggal lokal> where id = $1 and (last_sent_date is null or last_sent_date <> <tanggal lokal>) returning id`. Hanya baris yang terklaim dikirim | Panggilan cron yang tumpang tindih tidak bisa mengirim ganda | §9 cron | Set `last_sent_date` setelah kirim |
| D11 | pg_cron `* * * * *` + `net.http_post` dengan header dari `vault.decrypted_secrets`, `timeout_milliseconds := 10000` | Vercel Hobby cron hanya 1x/hari dengan presisi ±59 menit; default timeout pg_net 2000 ms terlalu pendek | §9, §14 | Vercel Cron |
| D12 | Service worker manual `public/sw.js`: precache `/offline` dan ikon; navigasi network-first dengan fallback `/offline`; `/_next/static/*` cache-first; respons lain tidak pernah di-cache | Halaman ber-sesi berisi data kesehatan tidak boleh tertinggal di Cache Storage HP keluarga | §11, §13 US9 | Serwist, next-pwa; cache app shell berisi data |
| D13 | Modal (ConfirmDialog, ProfileForm, ReminderForm, dialog admin, peringatan IGD, konfirmasi duplikat) memakai `<dialog>` native dibuka dengan `ref.showModal()` | modern-web-guidance `dialog`: fokus, inert, Escape, back gesture dari browser; Safari 15.4+ | §7 | Radix Dialog; atribut `command`/`commandfor` (baru Safari 26.2) |
| D32 | Kolom `readings.medication_taken boolean` diganti `readings.medication_timing text` dengan check `in ('sebelum','sesudah')`, nullable. Migrasi `0003`: backfill `true` menjadi `'sesudah'`, `false` dan `null` menjadi `null`, lalu hapus `medication_taken`. UI: kotak centang "Saya minum obat tensi" yang memunculkan radio wajib Sebelum / Sesudah. Aplikasi tidak menentukan urutan yang benar | Keputusan owner 2026-11-29: tidak semua pengguna minum obat; PNPK 2026 (sebelum) dan PERHI 2021 (sesudah) berbeda, jadi aplikasi hanya mencatat. `false` lama berarti "belum minum" atau "tidak minum obat" dan tidak bisa dibedakan, maka jadi `null` | §6 Catat, §8 Reading, §13 US2, US7, §14 | Radio Ya / Tidak lama; memilih satu urutan sebagai aturan |
| D31 | Kategori per pengukuran: Normal < 120/70, Meningkat 120/70 sampai 139/89, Hipertensi derajat 1 (140 sampai 159 / 90 sampai 99), Hipertensi derajat 2 (≥ 160 / ≥ 100); nilai yang lebih berat antara SYS dan DIA. Status rerata HBPM tiga tingkat: < 120/70, 120/70 sampai < 135/85, ≥ 135/85. Kode kategori `meningkat` menggantikan `normal-tinggi`; token warna `cat-normal-tinggi` diganti nama menjadi `cat-meningkat` dengan hex yang sama | Keputusan owner 2026-11-29 (opsi C1-c): PNPK 2026 acuan utama; batas bawah dari PNPK Tabel 2 (ESC 2024), derajat dari PNPK hal. 28 sampai 29 | §6 Kategori, §6 HBPM, §14 | (a) tetap ISH 2020 dari PERHI 2021; (b) ESC 2024 penuh tanpa derajat; label "Normal-tinggi" untuk 120 sampai 139 |
| D14 | Info chip kategori memakai Popover (tap atau Enter), bukan Tooltip | Radix Tooltip tidak terbuka saat disentuh; pengguna utama di HP | §6, §7 BpCategoryChip | Tooltip hover |
| D15 | Gemini lewat `ai.models.generateContent` dengan `config.responseMimeType: 'application/json'` dan `config.responseJsonSchema: z.toJSONSchema(AiInsightContentSchema)`. Output divalidasi zod sebelum disimpan. Model dari `GEMINI_MODEL` (ID stabil, bukan alias `-latest`) | Satu skema zod untuk prompt dan validasi; Gemini mengabaikan `minLength`/`maxLength` sehingga validasi wajib | §9 Gemini | `responseSchema` OpenAPI terpisah; Interactions API |
| D16 | Free tier Gemini tetap dipakai. Owner menerima risiko syarat "Do not submit sensitive, confidential, or personal information to the Unpaid Services" (keputusan owner 2026-11-27). Mitigasi: data minimum, persetujuan sekali (`app_users.ai_consent_at`), fitur bisa dimatikan per akun | Keputusan owner; mitigasi dari PRD §14 | §14 Risk | Ringkasan berbasis aturan; tunda US6 |
| D17 | PDF dibuat di browser dengan `@react-pdf/renderer`, hanya dimuat dari halaman Ekspor, dirender di Web Worker. Tanpa fallback main thread: yoga-layout memakai WebAssembly, dan render di halaman butuh `'wasm-unsafe-eval'` di CSP (deviasi 2026-11-29) | AC US7 mengizinkan keduanya; library berat tidak masuk bundle halaman lain | §11, §13 US7 | Render di server Vercel |
| D18 | Grafik PDF dari `lib/chart-geometry.ts` (fungsi murni) karena recharts tidak bisa dirender oleh @react-pdf | Satu sumber skala dan titik untuk PDF | §7 ReportDocument | Screenshot grafik web |
| D19 | Ikon Phosphor (`@phosphor-icons/react`), bobot `fill` untuk item nav aktif, `bold` untuk lainnya. Tanpa lucide-react | Pilihan owner; antislop R-04; keterbacaan lansia | §6 | Lucide, Tabler, Hugeicons |
| D20 | Login dibatasi: 5 kegagalan per username dalam 15 menit ditolak 15 menit (tabel `login_attempts`, hanya diakses secret key) | ASVS 5.0 6.3.1; rate limit per-IP Supabase melihat IP Vercel; dipilih owner | §13 US1 | Hanya rate limit Supabase |
| D21 | Password baru dan sementara ditolak jika ada di daftar 3000 password paling umum (`data/common-passwords.txt`) | ASVS 5.0 6.2.4; dipilih owner | §13 US10, US11 | Tanpa blocklist |
| D22 | Keluar: hapus push subscription device itu, lalu `POST /keluar` (route handler, bukan Server Action, karena Server Action tidak bisa menulis header respons bebas) yang memanggil `signOut` dan membalas `Clear-Site-Data: "cache", "cookies"` + redirect 303 ke `/login` | HP keluarga dipakai bergantian; notifikasi berisi nama profil; dipilih owner | §5 US1, §9 `signOut` | Hanya Server Action `signOut` |
| D23 | Installability US9 dibuktikan dengan Chrome DevTools > Application > Manifest tanpa error + install nyata di 1 Android dan 1 iPhone | Lighthouse 12+ menghapus kategori PWA; dipilih owner. PRD AC US9 perlu diperbarui (lihat bagian 9) | §13 US9 | Lighthouse 11.x |
| D24 | Tema: `next-themes` (class `.dark`, prop `nonce`), 3 pilihan Sistem/Terang/Gelap di halaman Pengaturan | Pola meta `color-scheme` + `light-dark()` butuh Safari 17.5, target PRD iOS 16.4 | §10 | Skrip inline + `light-dark()` |
| D25 | CSP nonce per request di `proxy.ts`: `script-src 'nonce-<n>' 'strict-dynamic' 'report-sample'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`; header statis lain di `next.config.ts` | modern-web-guidance `security` Phase 3 | §3 data kesehatan | Allowlist domain script |
| D26 | Supabase region Southeast Asia (Singapura), fungsi Vercel region `sin1` | Latensi Indonesia; fungsi dekat DB | §3 | Default `iad1` |
| D27 | Test: Vitest (unit + integrasi DB ke Supabase lokal via Docker), Playwright + axe (E2E dan a11y). Tanpa jsdom/Testing Library | E2E menutup perilaku komponen; dependency lebih sedikit | §11 Testing | Test komponen RTL + jsdom |
| D28 | Nama file kebab-case (`reading-form.tsx`), export PascalCase (`ReadingForm`) | Konvensi shadcn | §12 | File PascalCase |
| D29 | Tanpa CI GitHub Actions. Gerbang kualitas: `npm run verify` dan `npm audit --audit-level=high` dijalankan lokal; Vercel membangun setiap push sebagai pemeriksa kedua | Billing akun GitHub bermasalah (keputusan owner 2026-11-27); Stage 1 hanya layanan gratis tanpa pembayaran | §11 | GitHub Actions (`.github/workflows/ci.yml`, sudah dihapus) |
| D30 | Panduan = satu halaman statis `/panduan` di grup `(app)`, isi di `lib/panduan-content.ts`, tanpa tabel DB, tanpa library baru. Topik memakai `<details>` native. Checklist cara ukur satu sumber untuk `MeasurementGuide` dan Panduan. Pintu masuk lewat item bottom nav Panduan dan tautan "Pelajari". Tidak di-cache offline (D12) | Isi tidak berubah per pengguna; satu sumber teks mencegah dua versi klaim klinis; bottom nav tetap 5 item untuk lansia | PRD §6 Panduan, §13 US12 | Halaman publik tanpa login; Panduan di tabel DB atau MDX/CMS; cache offline |
| D33 | Navigasi 2026-12-05: bottom nav dan side rail berisi Beranda, Riwayat, Catat, Panduan, Pengaturan. Tab Akun menjadi Pengaturan di `/pengaturan`; Pengingat menjadi subhalaman `/pengaturan/pengingat` dan tidak punya tab sendiri. `/akun` dan `/pengingat` dialihkan permanen ke route baru. Pengaturan berisi menu Pengingat, Profil, Admin (khusus admin), ganti password, tema, keluar | Owner memilih route ikut berubah (CR 2026-12-05); Panduan lebih mudah ditemukan pengguna baru, Pengingat tetap terjangkau tanpa menambah item nav keenam | PRD §6, §13 CR 2026-12-05 | Label saja tanpa ubah route; Pengingat inline di halaman Pengaturan |

---

## 3. Libraries & Tooling

Verified on 2026-11-27 with `npm view <pkg> version license time engines peerDependencies dist-tags` dan `npm install --dry-run` untuk cek peer. Sumber stack: halaman rilis resmi dan dokumen vendor.

Stack versions (runtime, language, framework, platform):

| Component | Version | Channel (LTS / stable) | Support ends | Source URL |
|---|---|---|---|---|
| Node.js | 26.13.1 ("Lithium") | LTS (Active sejak 2026-10-28) | 2029-04-30 (maintenance mulai 2027-10-20) | https://github.com/nodejs/Release/blob/main/schedule.json |
| npm | 11.20.0 (bawaan Node 26.13.1) | stable | ikut Node | https://github.com/nodejs/node/releases |
| Vercel Node runtime | 26.x (default project baru) | LTS | tidak dipublikasikan | https://vercel.com/docs/functions/runtimes/node-js/node-js-versions |
| Next.js | 16.4.6 | Active LTS (major 16) | Active sampai major berikutnya; Maintenance LTS sampai 2027-10-21 (2 tahun dari rilis 2025-10-21) | https://nextjs.org/support-policy |
| React | 19.3.1 | stable (tanpa LTS) | tidak dipublikasikan | https://github.com/facebook/react/releases |
| TypeScript | 6.0.3 | stable (versi terbaru yang kompatibel; 7.0.2 adalah stable terbaru, lihat D2) | tidak dipublikasikan | https://github.com/microsoft/TypeScript/releases |
| Tailwind CSS | 4.3.5 | stable | tidak dipublikasikan | https://github.com/tailwindlabs/tailwindcss/releases |
| PostgreSQL | 17.12 dikelola Supabase (diverifikasi owner 2026-11-27 dengan `select version()` di remote: PostgreSQL 17.12 on aarch64-unknown-linux-gnu) | managed | mengikuti Supabase | https://supabase.com/docs/guides/platform/upgrading |
| Supabase CLI | 3.4.0 | stable | tidak dipublikasikan | https://www.npmjs.com/package/supabase |
| Target browser | Chrome/Edge/Firefox 111+, Safari 16.4+ (Next.js 16) | | | https://nextjs.org/blog/next-16 |

Runtime dependencies:

| Package | Version | Purpose | PRD ref | Why this one | License |
|---|---|---|---|---|---|
| next | 16.4.6 | Framework, routing, Server Actions, `proxy.ts`, `app/manifest.ts` | §11 | Active LTS; manifest dan proxy bawaan, tanpa library PWA | MIT |
| react, react-dom | 19.3.1 | UI | §11 | Dibutuhkan Next 16 | MIT |
| @supabase/supabase-js | 2.119.2 | Auth, Postgres, admin API | §9 | SDK resmi; `engines node >=22` cocok dengan Node 26 | MIT |
| @supabase/ssr | 0.12.7 | Sesi cookie di App Router | §9, §10 | SDK resmi; peer `supabase-js ^2.114.0` terpenuhi | MIT |
| zod | 4.6.7 | Validasi client + server, JSON schema Gemini (`z.toJSONSchema`) | §9, §11 | Satu skema untuk form, server, dan Gemini | MIT |
| react-hook-form | 7.92.0 | State form, isian tidak hilang saat gagal, `watch` untuk chip kategori | §10 | Alternatif platform dicek: `useActionState` + validasi native; React mereset field uncontrolled setelah action selesai sehingga isian hilang saat server membalas error | MIT |
| @hookform/resolvers | 7.0.9 | `zodResolver` | §11 | Peer `zod ^4`, `react-hook-form ^7.55` terpenuhi | MIT |
| radix-ui | 1.8.1 (lewat shadcn) | DropdownMenu (ProfileSwitcher), Popover (chip), Switch (pengingat, toggle PULSE) | §11 | Pilihan owner. Alternatif platform dicek: atribut `popover` (Safari iOS 18.3+, di bawah target 16.4) dan `<dialog>` (dipakai untuk modal, D13) | MIT |
| sonner | 2.0.8 | Toast "Tersimpan" dengan aksi | §6 | Komponen toast shadcn; live region bawaan; `duration: Infinity` + tombol tutup untuk toast beraksi | MIT |
| class-variance-authority, clsx, tailwind-merge | 0.7.1, 2.1.1, 3.7.1 | Utilitas kode komponen shadcn | §11 | Dibutuhkan kode shadcn yang disalin | Apache-2.0, MIT, MIT |
| @phosphor-icons/react | 2.1.10 | Ikon nav, aksi, detak tidak teratur | §6 | Pilihan owner (D19). Server Component impor dari `@phosphor-icons/react/dist/ssr` | MIT |
| recharts | 3.11.1 | Grafik garis SYS/DIA/PULSE | §11 | Pilihan owner; tooltip dan `accessibilityLayer` bawaan | MIT |
| react-is | 19.3.1 | Peer dependency recharts | §11 | Diminta peer recharts | MIT |
| @react-pdf/renderer | 4.9.2 | PDF di browser | §11 | PRD; tanpa durasi function Vercel | MIT |
| @google/genai | 3.6.1 | Gemini API | §9 | SDK resmi; `GenerateContentConfig` punya `responseMimeType`, `responseJsonSchema`, `abortSignal` (dicek di `dist/genai.d.ts`) | Apache-2.0 |
| web-push | 4.0.0 | Kirim Web Push VAPID | §9 | Rilis 2026-11-10 oleh maintainer (issue #1005 dikonfirmasi sah). ESM-only: impor `import * as webpush from 'web-push'` | MPL-2.0 |
| date-fns, @date-fns/tz | 4.4.0, 1.5.0 | Konversi zona waktu akun, format tanggal Indonesia | §11 | Alternatif platform dicek: `Intl.DateTimeFormat` bisa memformat di zona lain tetapi tidak mengubah waktu dinding lokal ke UTC; Temporal tidak ada di iOS 16.4 | MIT |
| next-themes | 0.4.6 | Tema tanpa flash | §10 | D24. Rilis terakhir 2025-03-11 (risiko R14) | MIT |
| server-only | 0.0.1 | Build gagal jika modul server diimpor di client | §13 US11 | Konvensi Next.js | MIT |

Dev dependencies:

| Package | Version | Purpose | PRD ref | Why this one | License |
|---|---|---|---|---|---|
| typescript | 6.0.3 | Type check | §11 | D2 | Apache-2.0 |
| @types/node, @types/react, @types/react-dom | 26.6.11, 19.3.3, 19.3.0 | Tipe | §11 | Cocok dengan Node 26 dan React 19.3 | MIT |
| @types/web-push | 3.6.4 | Tipe web-push | §9 | Untuk API 3.x; nama export 4.0 sama. Jika tipe tidak cocok, tulis `types/web-push.d.ts` minimal dan catat di log | MIT |
| tailwindcss, @tailwindcss/postcss | 4.3.5 | Styling | §11 | PRD | MIT |
| eslint | 9.39.5 | Lint | §11 | D3 | MIT |
| eslint-config-next | 16.4.6 | Aturan Next, React Hooks, jsx-a11y | §11 | D3 | MIT |
| prettier | 3.10.1 | Format | | Standar | MIT |
| vitest | 5.1.2 | Unit test dan test DB | §11 | PRD; `engines` mendukung Node 26 | MIT |
| vite | 8.4.0 | Peer dependency vitest | §11 | Peer `vite ^6.4 \|\| ^7 \|\| ^8` | MIT |
| @playwright/test | 1.65.1 | E2E, header, offline | | Peer opsional Next 16; emulasi Chromium mobile dan WebKit | Apache-2.0 |
| @axe-core/playwright | 4.14.1 | Audit a11y otomatis | §6 a11y | modern-web-guidance `accessibility` §13 | MPL-2.0 |
| supabase | 3.4.0 | CLI: stack lokal, migrasi, generate tipe | §12 | Butuh Docker (diizinkan di Laptop B) | MIT |

Alat lewat `npx` dengan versi terkunci (bukan dependency): `shadcn@4.23.1`, `lighthouse@13.6.0`, `modern-web-guidance@latest` (skill). Kunci VAPID: `npx web-push generate-vapid-keys` dari dependency terpasang.

Aset data:
- Plus Jakarta Sans TTF (Regular, SemiBold, Bold) untuk PDF, lisensi SIL OFL 1.1, sumber repo resmi Tokotype (`github.com/tokotype/PlusJakartaSans`). Web memakai `next/font/google`.
- Daftar 3000 password umum: SecLists `Passwords/Common-Credentials/10k-most-common.txt` (MIT), 3000 baris teratas. Path diverifikasi di T8.1.

Dev tooling (nama script persis):
- `npm run dev`: `next dev` (pakai `next dev --experimental-https` untuk uji push lokal)
- `npm run build`: `next build`
- `npm run start`: `next start`
- `npm run lint`: `eslint .`
- `npm run typecheck`: `tsc --noEmit`
- `npm run format` / `npm run format:check`: `prettier --write .` / `prettier --check .`
- `npm test`: `vitest run --project unit`
- `npm run test:db`: `vitest run --project db` (butuh `npx supabase start`)
- `npm run test:e2e`: `playwright test` (butuh Supabase lokal + `npm run build`)
- `npm run check:bundle`: `node scripts/check-bundle.mjs`
- `npm run db:reset`: `supabase db reset`
- `npm run db:types`: `supabase gen types typescript --local > lib/database.types.ts`
- `npm run verify`: `npm run lint && npm run typecheck && npm run format:check && npm test && npm run build && npm run check:bundle`

**Do not add:**
- `next-pwa`, `serwist`, `workbox-*`: PRD memakai service worker manual (D12).
- `lucide-react`: ikon Phosphor (D19). Hapus jika shadcn init memasangnya.
- `tw-animate-css`, `framer-motion`, `motion`: dial MOTION 1, tanpa animasi dekoratif. Hapus jika shadcn init memasangnya.
- `@supabase/auth-helpers-nextjs`: sudah digantikan `@supabase/ssr`.
- `@google/generative-ai`, `google-generativeai`: SDK lama.
- `axios`, `dayjs`, `luxon`, `moment`: `fetch` dan date-fns sudah cukup.
- `redux`, `zustand`, `@tanstack/react-query`, `swr`: data di-render Server Component (PRD §10).
- `jsdom`, `@testing-library/*`: D27.
- `dotenv`: Next.js memuat `.env.local`; Vitest memakai `loadEnv` dari vite.
- `invokers-polyfill`, `@oddbird/popover-polyfill`: tidak memakai atribut `command` atau `popover`.
- Script analytics atau pihak ketiga apa pun di halaman: modern-web-guidance `privacy` melarang script pihak ketiga di halaman data kesehatan.

Aturan menambah library: cek fitur platform dan dependency yang sudah ada dulu (`modern-web-guidance` search untuk UI). Tulis alasan satu baris di log. Perbarui tabel ini dengan versi, lisensi, dan tanggal rilis dari `npm view`.

---

## 4. Skills & Plugins Map

| Skill | Load when | Tasks |
|---|---|---|
| `modern-web-guidance:modern-web-guidance` | Setiap task HTML, CSS, atau JS client | T0.11, T0.13, T0.14, T1.3, T1.5, T1.7, T2.5 sampai T2.12, T3.3 sampai T3.5, T4.2 sampai T4.5, T5.5, T5.6, T6.3 sampai T6.7, T7.5, T7.6, T8.3, T8.7, T8B.2 sampai T8B.4, T9.2 sampai T9.4 |
| `antislop` + `antislop-ui` + `antislop-human` + `antislop-layoutmobile` | Setiap task yang membangun atau mengubah UI | Semua task UI di atas, T0.12 |
| `antislop-copywriting` | Teks UI baru yang tidak tertulis di PRD | T1.2, T1.3, T2.8, T3.4, T5.6, T6.3, T6.6, T6.7, T7.5, T8.3, T8.7, T8B.1, T8B.3 |
| `antislop-code` | Review komentar kode sebelum exit gate | Exit gate setiap fase |
| `react-expert` | Server Components, Server Actions, `useActionState`, Suspense, client components | T1.3 sampai T1.7, T2.5 sampai T2.12, T3.3 sampai T3.5, T4.3, T4.5, T5.5, T5.6, T6.3, T6.6, T7.5, T8.3, T8.7, T8B.2, T8B.3 |
| `postgres-pro` | Migrasi, constraint, index, trigger, RLS, pg_cron | T0.7, T0.9, T6.10, T7.1 |
| `owasp-security` | Auth, sesi, akses, input tak tepercaya, header, LLM, dependency, gerbang lokal | T0.4, T0.5, T0.9, T0.11, T1.1, T1.2, T1.4, T1.7, T6.6, T6.9, T7.2 sampai T7.4, T8.1, T8.2, T8.4 sampai T8.6, T9.1, T9.2 |
| `sentry-security-review` | Review keamanan kedua dengan pelaporan berbasis keyakinan | Exit gate fase 1, 6, 7, 8; T9.1 |
| `dataviz` | Grafik, stat tile, warna seri | T4.3, T4.4, T5.2, T5.4 |
| `ui-ux-pro-max` | Opsional saat menyusun DESIGN.md (palet, pasangan font) | T0.12 |
| `superpowers:test-driven-development` | Logika baru dengan nilai contoh PRD (test dulu, lalu kode) | T1.1, T2.1, T2.2, T3.1, T4.1, T5.2, T5.3, T6.1, T6.8, T7.2, T7.3, T8.1, T8B.1 |
| `superpowers:systematic-debugging` | Bug atau test gagal yang penyebabnya belum jelas | Kapan saja |
| `superpowers:verification-before-completion` | Sebelum menandai task `[x]` atau exit gate lolos | Semua task |
| `ponytail:ponytail` | Selalu aktif (hook sesi) | Semua task |
| `ponytail:ponytail-review` | Review lean-code dan logika di akhir fase | Exit gate setiap fase |
| `run` | Menjalankan app untuk click-through dan screenshot | Exit gate fase UI |
| `prd-maker` | Sinkron PRD setelah keputusan yang mengubah AC (bagian 9 R1, R4) | Sebelum fase 6 dan 7 |

Phase gate reviews:
- Semua fase: `ponytail:ponytail-review` atas perubahan fase, `antislop-code` atas komentar.
- Fase 1, 6, 7, 8 (auth, endpoint publik, LLM, admin): `owasp-security` workflow review + `sentry-security-review`.
- Fase UI (1 sampai 8B): antislop Delivery Gate (4 blok) + Human, UI, Layoutmobile, Copywriting Skill Checklist + cek `modern-web-guidance` atas guide yang dipakai fase itu.
- Fase 9: semua review di atas atas seluruh repo.

Suggested skills (tidak terpasang):
- `gemini-api` dari Google (`npx skills add google/skills`, pilih `gemini-api`). Catatan: skill ini menargetkan Gemini platform berbayar (Vertex/Agent Platform, `GOOGLE_GENAI_USE_ENTERPRISE`). Untuk free tier AI Studio, pakai hanya bagian referensi SDK `@google/genai`; jangan ikuti langkah billing atau ADC.
- Skill khusus Next.js dan Supabase: tidak ada yang terpasang. Aturannya ditulis inline di bagian 5.

---

## 5. Engineering Standards

### 5.1 Security

**Aset dan sensitivitas:**
- Data kesehatan: `readings` (SYS, DIA, PULSE, waktu, obat, catatan), `ai_insights`. Data pribadi spesifik menurut UU PDP (UU 27/2022).
- Data diri profil: nama lengkap, jenis kelamin, tanggal lahir, tinggi, berat.
- Kredensial: password akun (dikelola Supabase Auth, bcrypt), cookie sesi.
- Secret server: `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`, password DB Supabase.

**Trust boundaries:** lihat bagian 2.

**Threat table:**

| Threat | Mitigation | Enforced by |
|---|---|---|
| User membaca/mengubah data akun lain (IDOR) | RLS di setiap tabel; `notFound()` saat baris tidak kembali | T0.9 `tests/db/rls.test.ts` (2 user, semua tabel, semua operasi) |
| Admin membaca data kesehatan akun lain | Tidak ada policy admin di `profiles`, `readings`, `ai_insights`, `reminders`, `push_subscriptions` | T0.9, T8.7 `tests/db/admin.test.ts` |
| User menaikkan role atau mengaktifkan diri | Column grant (D7); aksi admin pakai secret key + `requireAdmin()` | T0.9 test update `role` ditolak; T8.4 |
| Secret key bocor ke client | `import 'server-only'` di `lib/supabase/admin.ts`, `lib/gemini.ts`, `lib/push.ts`; tidak ada prefix `NEXT_PUBLIC_`; scan bundle | T0.4 `npm run check:bundle`, T0.10 |
| Pendaftaran publik | `enable_signup = false` (lokal), toggle dashboard (remote) | T0.6, T0.15: `POST /auth/v1/signup` ditolak |
| Brute force login | D20 throttle + rate limit Supabase | T1.2 `tests/db/auth.test.ts` percobaan ke-6 ditolak |
| Open redirect lewat `?next=` | `safeNext()`: hanya path relatif yang diawali `/` dan bukan `//` atau `/\` | T1.1 `lib/auth.test.ts` |
| XSS | React escaping; tanpa `dangerouslySetInnerHTML` kecuali skrip next-themes dengan nonce; CSP nonce `strict-dynamic`; output AI dirender sebagai teks | T1.4 `e2e/headers.spec.ts`, T7.5, T9.2 |
| CSRF | Server Actions Next.js membandingkan `Origin` dan `Host`; route handler hanya menerima `application/json` + sesi; cookie `SameSite=Lax` | T1.4, T6.6 test POST tanpa sesi 401 |
| Endpoint cron disalahgunakan | Bearer `CRON_SECRET` dibandingkan dengan `crypto.timingSafeEqual`; env kosong juga 401 | T6.9 `tests/db/cron.test.ts` |
| Pengingat terkirim ganda | Klaim sebelum kirim (D10) | T6.9 test 2 panggilan paralel hanya 1 kirim |
| Subscription palsu atau milik orang lain | Validasi zod (`endpoint` https, `keys.p256dh`, `keys.auth` base64url); `owner_id` dari sesi, tidak dari body | T6.6 |
| Prompt injection lewat catatan bebas | Catatan, nama, dan teks bebas tidak pernah dikirim; payload hanya angka, enum, boolean, tanggal | T7.2 `lib/gemini-input.test.ts` |
| Output AI berbahaya (diagnosis, obat) | System instruction PRD §9; label AI tetap; validasi zod; render teks | T7.3, T7.5 |
| Kuota Gemini habis atau disalahgunakan | 5 analisis per profil per hari lokal, 429; `abortSignal` 20 s | T7.4 `tests/db/ai-insight.test.ts` |
| Data kesehatan tertinggal di HP keluarga | SW tidak meng-cache respons ber-sesi (D12); D22 saat keluar | T6.5 `e2e/pwa.spec.ts`, T1.7, T6.11 |
| Clickjacking | `frame-ancestors 'none'` + `X-Frame-Options: DENY` | T0.11, T1.4 |
| Supply chain | `package-lock.json` di-commit; `npm ci`; `npm audit --audit-level=high` dijalankan lokal di exit gate setiap fase (tanpa CI, lihat D29) | T0.5, T9.1 |
| Data sensitif di log | Aturan 5.8 | T9.1 grep log statements |

**Secrets:**

| Secret | Disimpan di | Bukti tidak masuk bundle client |
|---|---|---|
| `SUPABASE_SECRET_KEY` | Vercel env (Production, Preview), `.env.local` | Hanya diimpor `lib/supabase/admin.ts` (`server-only`); `check:bundle` mencari nilai dan prefix `sb_secret_` di `.next/static` |
| `GEMINI_API_KEY` | Vercel env | Hanya `lib/gemini.ts` (`server-only`); `check:bundle` mencari nilai dan prefix `AIza`; T7.7 cari di DevTools Sources |
| `VAPID_PRIVATE_KEY` | Vercel env | Hanya `lib/push.ts` (`server-only`); `check:bundle` mencari nilai |
| `CRON_SECRET` | Vercel env + Supabase Vault `cron_secret` (dibuat manual per environment, tidak di migrasi) | Hanya route cron; `check:bundle` mencari nilai |
| Password DB Supabase | Dashboard Supabase dan password manager owner | Tidak dipakai app |

`scripts/check-bundle.mjs` membaca `.env.local` (env proses menimpa file), mencari setiap nilai secret di atas dan prefix `sb_secret_`, `AIza` di semua file `.next/static/**`, lalu keluar dengan kode 1 jika ada temuan.

**Access control (policy per tabel, semua dengan `(select auth.uid())`):**

| Tabel | select | insert | update | delete | Test 2 user |
|---|---|---|---|---|---|
| `app_users` | baris sendiri, atau semua jika `is_admin()` | tidak (hanya secret key) | baris sendiri, kolom `display_name`, `timezone`, `ai_consent_at` saja | tidak | `tests/db/rls.test.ts` |
| `profiles` | `owner_id = uid` | `owner_id = uid` | `owner_id = uid` | `owner_id = uid` | sama |
| `readings` | `exists profil milik uid` | sama (with check) | sama (using + with check) | sama | sama |
| `reminders` | `owner_id = uid` | `owner_id = uid`, dan `profile_id` null atau milik uid | sama | sama | sama |
| `push_subscriptions` | `owner_id = uid` | `owner_id = uid` | `owner_id = uid` | `owner_id = uid` | sama |
| `ai_insights` | `exists profil milik uid` | tidak (route menyimpan dengan sesi user lewat policy insert `exists profil milik uid`) | tidak | tidak | sama |
| `login_attempts` | tidak ada policy (RLS aktif, hanya secret key) | tidak | tidak | tidak | test anon dan authenticated mendapat 0 baris |

`is_admin()`: `security definer`, `set search_path = ''`, `select exists (select 1 from public.app_users where id = auth.uid() and role = 'admin' and is_active)`, `revoke execute ... from anon`.

**Input validation:** satu file `lib/schemas.ts` (zod) dipakai `zodResolver` di form dan `safeParse` di setiap Server Action dan Route Handler. Check constraint DB mencerminkan skema yang sama (bagian 5.2). Validasi client hanya UX; server selalu memvalidasi ulang.

**Data ke pihak ketiga:**

| Tujuan | Field yang boleh dikirim | Test |
|---|---|---|
| Gemini | `umur` (tahun), `jenisKelamin`, `tinggiCm`, `beratKg`, `imt` (null jika kosong); ringkasan terhitung (rerata HBPM pagi/malam/gabungan + status cukup data, rerata nadi, rerata tekanan nadi, jumlah sesi); daftar `{ measuredAt (waktu lokal), sys, dia, pulse, irregularHeartbeat }` | `lib/gemini-input.test.ts`: field ada; string nama lengkap, nama panggilan, tanggal lahir persis, username, catatan tidak ada di JSON yang diserialisasi |
| Push service | `title`, `body` (`<label> · <nama panggilan>`), `url` (`/catat?p=<profileId>`), terenkripsi Web Push | `lib/push.test.ts` |
| Supabase | Semua data app (pemroses utama) | RLS test |

**Dependency hygiene:** `package-lock.json` di-commit; `npm ci` untuk instal bersih; `npm audit --audit-level=high` dijalankan lokal sebelum commit terakhir tiap fase dan wajib 0 temuan high/critical atau tercatat dengan alasan. Tanpa CI (D29): gerbang kualitas adalah `npm run verify` lokal, ditambah build Vercel saat deploy.

### 5.2 Reliability

**Error handling:**
- Tidak ada error yang ditelan. Setiap `catch` mengembalikan `{ error: string }` berbahasa Indonesia ke UI dan mencatat event di server (5.8).
- Pesan ke user dari PRD §6: "Gagal menyimpan. Coba lagi.", "Kamu sedang offline. Pengukuran belum bisa disimpan.", "Analisis AI sedang tidak tersedia. Coba lagi nanti.", "Username atau password salah", "Akun dinonaktifkan. Hubungi admin.", "Batas analisis hari ini tercapai."
- Isian form tidak pernah hilang saat simpan gagal (react-hook-form menyimpan state di client; Server Action mengembalikan error, tidak melempar).
- Setiap segmen route data punya `loading.tsx` (skeleton) dan `error.tsx` (pesan + tombol "Coba lagi" yang memanggil `reset()`).

**Idempotency dan duplikat:**
- Cron pengingat: klaim sebelum kirim (D10).
- Pengukuran: konfirmasi duplikat ±2 menit di server (`needsConfirm`), dilewati saat `seq=2`.
- Tombol submit nonaktif setelah submit valid sampai respons datang (mencegah double post, modern-web-guidance `forms`).
- Push subscription: upsert by `endpoint`.
- AI: hitung `ai_insights` hari lokal sebelum memanggil Gemini.

**Integritas data (check constraint mencerminkan zod):**
- `readings`: `systolic between 50 and 299`, `diastolic between 30 and 200`, `pulse between 30 and 200`, `systolic > diastolic`, `measured_at <= now() + interval '5 minutes'`, `char_length(note) <= 500`, `period in ('pagi','malam','lainnya')`, `arm in ('kiri','kanan')`.
- `profiles`: `char_length(full_name) between 1 and 100`, `char_length(nickname) between 1 and 30`, `birth_date between '1900-01-01' and current_date`, `height_cm between 50 and 250`, `weight_kg between 2 and 300`, `sex in ('L','P')`.
- `app_users`: `username ~ '^[a-z0-9_]{3,20}$'` unique, `role in ('admin','user')`.
- `reminders`: `time_local ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`, `char_length(label) between 1 and 40`, `days_of_week <@ array[0,1,2,3,4,5,6]` dan tidak kosong.
- Profil terakhir tidak bisa dihapus: ditegakkan di `lib/data/profiles.ts` (bukan trigger DB, supaya cascade dari `app_users` tetap jalan). Pengecualian ini dicatat.
- Migrasi forward-only, dibuat dengan `npx supabase migration new <nama>`, tidak pernah mengedit migrasi yang sudah di-push ke remote. Setiap migrasi direview dengan `postgres-pro` sebelum `npx supabase db push`.

**Kegagalan pihak ketiga:**
- Gemini: `abortSignal: AbortSignal.timeout(20000)`; 429/5xx/timeout/output tidak valid membalas 502 dengan pesan PRD; analisis terakhir tetap tampil; tidak ada baris tersimpan.
- web-push: 404/410 menghapus subscription; error lain dicatat (kode status saja) dan pengiriman ke subscription lain lanjut.
- pg_net: respons tersimpan 6 jam di `net._http_response`; kueri cek: `select status_code, error_msg, created from net._http_response order by created desc limit 20`.
- Supabase down: halaman menampilkan `error.tsx`; form menampilkan "Gagal menyimpan. Coba lagi."

**Batas free tier dan cara tetap di dalamnya:**

| Layanan | Batas (sumber, dicek 2026-11-27) | Pemakaian rencana |
|---|---|---|
| Vercel Hobby | 1.000.000 function invocations/bulan, 4 CPU-jam Active CPU, 100 GB Fast Data Transfer, durasi max 300 s, log runtime 1 jam, non-komersial | Cron 43.200 panggilan/bulan (4,3%). Route cron wajib selesai < 1 s untuk ≤ 20 pengingat |
| Supabase Free | 500 MB DB/project, 2 project aktif, 5 GB egress, 50.000 MAU, pause setelah 7 hari aktivitas rendah (restore sampai 1 tahun) | ±15.000 pengukuran/tahun untuk 10 profil (±5 MB dengan index). Cron memanggil API Supabase tiap menit lewat route, terhitung aktivitas ("making API calls to your project") |
| Gemini free tier | Limit per project (bukan per key), dilihat di AI Studio; RPD reset tengah malam waktu Pasifik; konten dipakai Google untuk meningkatkan produk | Maks 5/profil/hari; hasil di-cache di `ai_insights` |

### 5.3 UI Quality (anti-slop)

- **Sumber arah desain:** PRD §6 Design Read dan Design Direction. `DESIGN.md` belum ada: T0.12 membuatnya dari PRD dan meminta persetujuan owner sebelum task UI fase 1 (antislop R-37).
- **Design Read (dari PRD):** utilitas kesehatan pribadi untuk keluarga Indonesia termasuk lansia, bahasa visual tenang dan klinis tapi hangat, dial **ENERGY 1 / RHYTHM 1 / MOTION 1**.
  - MOTION 1: hanya transisi state (≤ 150 ms) dan hover. Semua transisi di dalam `@media (prefers-reduced-motion: no-preference)`.
  - RHYTHM 1: layar konsisten (struktur kartu dan form yang sama di semua halaman) adalah pilihan sengaja, bukan kebetulan.
- **Identity motif:** angka tensi besar dengan `font-variant-numeric: tabular-nums`, format `120/80` dengan `64 bpm` di bawahnya. Dipakai di LatestReadingCard, ReadingList, dan PDF.
- **Tipografi:** Plus Jakarta Sans via `next/font/google`. Alasan dari PRD: identitas Jakarta, terbaca di ukuran besar, punya tabular numerals (diverifikasi T0.13).
- **Warna:** 1 netral hangat (latar), 1 teal tua (aksi utama), 4 warna semantik kategori (Normal, Meningkat, Hipertensi derajat 1, Hipertensi derajat 2; D31). Kategori selalu bersama label teks. Hex dan rasio kontras di DESIGN.md.
- **Navigasi:** bottom nav 5 item (Beranda, Riwayat, Catat di tengah sebagai aksi utama, Panduan, Pengaturan) dengan label teks di bawah ikon; side rail di desktop. Item hanya dirender jika halamannya sudah ada (R-24). Halaman Pengingat dibuka dari menu Pengaturan (`/pengaturan/pengingat`) dan tidak punya item nav sendiri. Halaman Profil dijangkau dari ProfileSwitcher ("Kelola profil") dan Pengaturan. Halaman Admin dijangkau dari Pengaturan, hanya untuk admin.
- **State wajib per tampilan data (teks dari PRD §6):**

| Tampilan | Empty | Loading | Error |
|---|---|---|---|
| Beranda | "Belum ada pengukuran untuk <nama profil>." + "Catat pengukuran pertama" | skeleton kartu dan grafik | `error.tsx` + "Coba lagi" |
| Analisis AI | "Analisis butuh minimal 5 pengukuran. Saat ini: <n>." | "Membuat analisis…" | "Analisis AI sedang tidak tersedia. Coba lagi nanti." + analisis terakhir tetap tampil |
| Riwayat | "Tidak ada pengukuran di rentang ini." + "Lihat semua" | skeleton daftar | `error.tsx` |
| Ekspor | "Unduh PDF" nonaktif + "Tidak ada data di rentang ini." | "Menyiapkan PDF…" | pesan gagal + "Coba lagi" |
| Pengingat | "Belum ada pengingat. Pedoman hipertensi menganjurkan ukur pagi (1 jam setelah bangun) dan malam (sebelum tidur)." + "Tambah pengingat pagi dan malam" | skeleton daftar | `error.tsx` |
| Catat | form kosong | "Menyimpan…" | "Gagal menyimpan. Coba lagi." + "Coba lagi"; banner offline |
| Profil | (minimal 1 profil selalu ada) | skeleton daftar | `error.tsx` |
| Admin | daftar berisi minimal admin sendiri | skeleton tabel | `error.tsx` |

- **Aset yang belum disetujui owner:** logo memakai wordmark teks "TensiKami". Ikon PWA 192/512/maskable memakai placeholder monogram yang ditandai placeholder di `public/icons/README.md` dan di bagian 9 (R-23). Tanpa foto, avatar, ilustrasi, testimoni, atau statistik.
- **Gate:** setiap task UI ditutup dengan antislop Delivery Gate (laporan PASS/FAIL 4 blok dengan bukti) + Human, UI, Layoutmobile, Copywriting Skill Checklist. Report yang berisi FAIL tidak boleh diserahkan.

### 5.4 Accessibility

Target WCAG 2.2 AA (PRD §3). Aturan dan cara cek:

| Aturan | Cara cek |
|---|---|
| Teks dasar ≥ 17px (`1.0625rem` di `body`), tanpa mengubah `font-size` di `:root`/`html`; `<meta name="text-scale" content="scale">` | DevTools computed style; grep `globals.css` tidak ada `html { font-size` |
| Kontrol form `font-size: max(1rem, 1em)` (mencegah zoom iOS) | DevTools computed style |
| Tap target ≥ 48px (52px untuk `pointer: coarse` di input) | `e2e/a11y.spec.ts` mengukur `getBoundingClientRect` semua kontrol ≥ 48 |
| Kontras teks ≥ 4.5:1 (teks besar ≥ 3:1), non-teks (border input, fokus, titik grafik, chip) ≥ 3:1, di kedua tema | `python ~/.claude/skills/antislop-human/contrast-check.py "<fg>" "<bg>"` untuk setiap pasangan di DESIGN.md; axe |
| Kategori tidak pernah hanya warna (selalu label teks) | Review + axe |
| Setiap field punya `<label for>` terlihat; hint dan error lewat `aria-describedby`; `aria-invalid` hanya setelah interaksi | axe + review |
| Validasi saat `blur` (jika diubah) dan `submit`; hapus error saat `input`; fokus ke field invalid pertama saat submit | `e2e/catat.spec.ts` |
| Pilihan 2 sampai 5 opsi memakai radio (Periode, Lengan, Sebelum/Sesudah minum obat, Jenis kelamin, Tema); "Saya minum obat tensi" adalah kotak centang yang membuka radio | Review |
| `autocomplete`: `username`, `current-password`, `new-password`; username `autocapitalize="none" autocorrect="off" spellcheck="false"` | Review |
| Semua kontrol bisa Tab, aktif Enter/Space, dialog tutup Escape; `:focus-visible` ≥ 3:1; tanpa `outline: none` tanpa pengganti | Uji keyboard manual per fase; axe |
| Modal memakai `<dialog>` + `showModal()`, `aria-labelledby` ke judul, `autofocus` pada aksi aman di dialog hapus | `e2e/riwayat.spec.ts` Escape menutup |
| `cursor: pointer` di base layer untuk semua kontrol aktif, `not-allowed` untuk disabled | `e2e/a11y.spec.ts` cek computed cursor |
| Grafik punya `aria-label` (rerata dan tren) dan alternatif tabel (ReadingList di Riwayat) | Review + axe |
| Toast di satu region bernama; toast beraksi tidak hilang otomatis; tidak muncul saat dialog modal terbuka | `e2e/catat.spec.ts` |
| `prefers-reduced-motion` dihormati; zoom tidak diblokir (tanpa `maximum-scale`, `user-scalable=no`) | `e2e/a11y.spec.ts` cek meta viewport |
| Teks bisa diperbesar 200% tanpa terpotong; reflow di lebar 320px tanpa scroll 2 arah | Manual per fase UI; `e2e/a11y.spec.ts` viewport 320 cek `scrollWidth <= innerWidth` |
| `<html lang="id">`, `<title>` unik per halaman, landmark `header`, `nav`, `main`, satu `h1`, skip link | axe + review |

Uji otomatis: `e2e/a11y.spec.ts` menjalankan axe di setiap halaman yang ada, tema terang dan gelap, viewport 360x800 Chromium dan WebKit. Syarat: 0 pelanggaran `serious` atau `critical`. Uji manual pembaca layar (TalkBack + Chrome Android, VoiceOver + Safari iOS) di T9.3.

### 5.5 Performance

| Budget | Sumber | Cara ukur | Kapan |
|---|---|---|---|
| Catat 1 pengukuran dari buka app sampai tersimpan ≤ 20 s di HP | PRD §2 | Stopwatch 5 kali di HP Android kelas menengah (PWA terpasang di fase 6+), median dicatat | T2.13, T9.4 |
| ≥ 95% notifikasi tiba ≤ 2 menit dari jam diatur (Android Chrome, PWA terpasang) | PRD §2 | 3 hari × 2 pengingat × 2 HP; catat jam dijadwalkan vs jam notifikasi di HP (screenshot) | T6.13 |
| PDF 90 hari (±180 pengukuran) ≤ 5 s di HP kelas menengah, tanpa freeze UI > 1 s | PRD §2, AC US7 | `performance.now()` dari klik sampai Blob siap, ditampilkan di console dev; Chrome remote DevTools Performance: tidak ada long task > 1000 ms | T5.7 |
| LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 (p75 data lapangan) | modern-web-guidance `performance` | Tidak ada data lapangan (tanpa analytics, lihat 5.1). Lab: `npx lighthouse@13.6.0 <url> --preset=perf --form-factor=mobile` di Beranda dan Catat. Nilai lapangan ditulis "not measured" | T9.4 |
| `@react-pdf/renderer` dan `recharts` tidak dimuat di `/catat` | D17, modern-web-guidance code-splitting | DevTools Network di `/catat`: tidak ada chunk yang berisi modul tersebut | T5.6, T9.4 |
| Grafik memesan tinggi tetap sebelum dimuat (CLS) | modern-web-guidance | Skeleton dengan tinggi sama | T4.3 |

Angka yang tidak diukur ditulis "not measured", tidak pernah ditebak.

### 5.6 Testing Strategy

**Unit test (Vitest `unit`, tanpa jaringan), memakai nilai contoh PRD:**
- `lib/bp.test.ts`: kategori (D31) 119/69 Normal, 120/60 Meningkat, 110/70 Meningkat, 139/89 Meningkat, 140/70 Derajat 1, 135/90 Derajat 1, 160/90 Derajat 2, 150/100 Derajat 2; `isVeryHigh` 179/109 false, 180/90 true, 120/110 true; `defaultPeriod` 02.59 malam, 03.00 pagi, 11.59 pagi, 12.00 lainnya, 16.59 lainnya, 17.00 malam; sesi jarak 10 menit satu sesi, 11 menit dua sesi; pembuangan hari pertama; batas 3 hari (2 hari tidak cukup, 3 cukup); pembulatan rerata; status rerata (D31) 119/69 normal, 120/60 dan 110/70 di atas normal, 134/84 di atas normal, 135/70 dan 120/85 di atas batas; ringkasan min, maks, jumlah, rerata nadi, rerata tekanan nadi; selisih SYS > 10 dalam sesi.
- `lib/profile.test.ts`: umur sehari sebelum dan pada hari ulang tahun, lahir 29 Februari pada tahun bukan kabisat; IMT 170 cm 65 kg = 22,5; label IMT 18,4 / 18,5 / 22,9 / 23,0 / 25,0 / 25,1; `nicknameFromFullName`; `parseDecimal` koma dan titik.
- `lib/schemas.test.ts`: batas reading (49/50, 299/300, SYS = DIA ditolak), waktu > now + 5 menit ditolak, catatan 501 karakter ditolak, pesan error berbahasa Indonesia.
- `lib/auth.test.ts`: normalisasi username (trim, lowercase), regex, email sintetis, `safeNext` (`/riwayat` ok, `//evil.com`, `https://evil.com`, `/\evil` ditolak).
- `lib/reminders.test.ts`: jendela 10 menit (tepat jam, +9 menit, +10 menit tidak), pergantian hari (pengingat 23.55 dicek 00.03), filter hari, zona `Asia/Jakarta` dan `Asia/Makassar`, sudah terkirim hari ini.
- `lib/push.test.ts`: payload dengan dan tanpa profil.
- `lib/gemini-input.test.ts`: field wajib ada, field terlarang tidak ada, field kosong `null` dan tercantum untuk `keterbatasanData`.
- `lib/gemini.test.ts`: skema menolak output tidak valid; system instruction memuat aturan wajib PRD §9.
- `lib/report.test.ts`, `lib/chart-geometry.test.ts`: "Tidak diisi", nama file slug, baris tabel, skala titik.
- `lib/password.test.ts`: < 8 ditolak, sama dengan lama ditolak, password umum ditolak.
- `lib/panduan-content.test.ts`: contoh nilai tiap baris tabel kategori menghasilkan kategori yang sama lewat `bpCategory()`; tiap topik bagian Rujukan klinis punya sumber (dokumen, tabel atau bab, halaman) tidak kosong; seluruh teks lolos daftar terlarang (nama dan golongan obat, pola dosis `\d\s?mg`, "Anda hipertensi"); kata umum "obat" lolos.

**Integration test (Vitest `db`, Supabase lokal):**
- `tests/db/rls.test.ts`: 2 user untuk setiap tabel dan operasi; admin tidak bisa membaca `profiles`, `readings`, `ai_insights` akun lain; update kolom `role` ditolak.
- `tests/db/constraints.test.ts`, `tests/db/triggers.test.ts`: check constraint, profil default dibuat saat `app_users` dibuat, `weight_updated_at` hanya berubah saat berat berubah, `updated_at`.
- `tests/db/auth.test.ts`: pesan login salah, akun nonaktif, throttle, sign-up ditolak.
- `tests/db/readings.test.ts`, `profiles.test.ts`, `reminders.test.ts`, `cron.test.ts`, `ai-insight.test.ts`, `password.test.ts`, `admin.test.ts`: fungsi `lib/data/*` dengan client user nyata; Gemini dan web-push di-inject sebagai fungsi palsu.

**E2E (Playwright, Chromium 360x800 dan WebKit iPhone):** `e2e/login.spec.ts`, `catat.spec.ts`, `riwayat.spec.ts`, `profil.spec.ts`, `beranda.spec.ts`, `ekspor.spec.ts`, `pengingat.spec.ts`, `pwa.spec.ts`, `ai.spec.ts` (Gemini dipalsukan lewat env `GEMINI_FAKE=1` dari `webServer.env` Playwright; ditolak saat `VERCEL_ENV=production`), `ganti-password.spec.ts`, `admin.spec.ts`, `panduan.spec.ts`, `a11y.spec.ts`, `headers.spec.ts`.

**Manual dan perangkat nyata:** push Android + iPhone 3 hari (T6.13), install PWA (T6.12), performa PDF (T5.7), waktu catat (T2.13), TalkBack/VoiceOver (T9.3).

**Aturan:** perbaikan bug dimulai dengan test yang gagal, lalu kode, lalu test lolos.

### 5.7 Code Conventions

Struktur folder (PRD §12 dengan penyesuaian D4, D6, D18):

```
app/                 # sesuai PRD §12, ditambah loading.tsx dan error.tsx per segmen data
components/ui/       # shadcn (dropdown-menu, popover, switch, sonner)
components/<fitur>/  # readings, dashboard, export, reminders, profiles, admin, shell
lib/supabase/        # server.ts, admin.ts (server-only). Tanpa client.ts (D4)
lib/actions/         # Server Actions tipis: auth, readings, profiles, reminders, admin
lib/data/            # Logika DB, client sebagai parameter pertama (D6)
lib/bp.ts, profile.ts, reminders.ts, auth.ts, password.ts, report.ts, chart-geometry.ts,
lib/gemini-input.ts, gemini.ts (server-only), push.ts (server-only), schemas.ts, types.ts, database.types.ts
data/common-passwords.txt
public/sw.js, public/icons/, public/fonts/
supabase/migrations/, supabase/seed.sql, supabase/config.jsonc
scripts/check-bundle.mjs
tests/db/            # integration test
e2e/                 # Playwright
docs/evidence/       # screenshot bukti uji perangkat (tanpa data pribadi nyata)
proxy.ts
```

- Nama file kebab-case, export PascalCase untuk komponen, camelCase untuk fungsi (D28).
- `'use client'` hanya di komponen daun yang interaktif. Server Component mengambil data dan menghitung nilai turunan (kategori, HBPM, statistik), lalu meneruskan hasilnya.
- Logika bisnis di `lib/*.ts` murni (tanpa I/O) dan diuji unit. I/O hanya di `lib/data`, `lib/actions`, route handler.
- Waktu disimpan UTC (`timestamptz`); konversi dengan `TZDate` dari `@date-fns/tz` memakai `app_users.timezone`; format Indonesia dengan locale `id` date-fns. Angka desimal ditampilkan dengan koma (22,5); input menerima koma atau titik.
- Teks UI Bahasa Indonesia langsung di komponen (satu bahasa, tanpa library i18n).
- Komentar hanya menjelaskan alasan, tidak menjelaskan apa yang dilakukan kode. Tidak ada kode mati, export yang tidak dipakai, atau abstraksi "untuk nanti". Shortcut dengan batas yang diketahui diberi komentar `shortcut: <batas>, <kapan di-upgrade>`.

### 5.8 Observability

- Dicatat di server (`console.info`/`console.error` dengan objek terstruktur): ringkasan cron `{ event: 'cron_reminders', claimed, sent, removed, failed }`, error Gemini `{ event: 'ai_error', status, model }`, kegagalan login `{ event: 'login_failed' }` dan throttle `{ event: 'login_throttled' }`, aksi admin `{ event: 'admin_action', action }`, error tak terduga (pesan error, tanpa payload).
- Tidak pernah dicatat: password, token, cookie, secret, nilai tensi, nama, tanggal lahir, catatan, endpoint atau kunci push, isi prompt atau respons Gemini, username, IP.
- Log runtime Vercel Hobby hanya 1 jam: bukti uji push memakai `net._http_response` (6 jam) dan screenshot HP. Tanpa layanan logging pihak ketiga.

---

## 6. Environments & Setup

**Akun dan layanan (semua gratis, tanpa metode pembayaran):**

| Layanan | Plan | Batas penting | Catatan |
|---|---|---|---|
| GitHub | Free, repo privat | Tanpa Actions (billing akun, D29) | Owner membuat repo dan menjalankan semua perintah Git |
| Vercel | Hobby | Lihat 5.2; non-komersial | Project terhubung ke repo GitHub; Node 26.x; region fungsi `sin1`; Deployment Protection (Vercel Authentication) aktif untuk Preview |
| Supabase | Free | Lihat 5.2; 2 project aktif | Project `tensikami-prod` (region Singapura). Project `tensikami-staging` untuk Preview jika slot kosong (lihat A6) |
| Google AI Studio | Free tier, tanpa billing | Limit per project di AI Studio | API key dibuat di project tanpa billing |
| Docker Desktop | gratis (pemakaian pribadi) | | Untuk `npx supabase start` |

**Environment variables:**

| Name | Client or server | Secret | Set in | Used by |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | server (nama publik sesuai PRD, nilai tidak rahasia) | no | `.env.local`, Vercel (Production, Preview) | `lib/supabase/server.ts`, `lib/supabase/admin.ts` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | server (publik by design) | no | `.env.local`, Vercel | `lib/supabase/server.ts` |
| `SUPABASE_SECRET_KEY` | server | yes | `.env.local`, Vercel | `lib/supabase/admin.ts` saja |
| `USERNAME_EMAIL_DOMAIN` | server | no | `.env.local`, Vercel | `lib/auth.ts` |
| `GEMINI_API_KEY` | server | yes | `.env.local` (opsional), Vercel Production | `lib/gemini.ts` saja |
| `GEMINI_MODEL` | server | no | `.env.local`, Vercel | `lib/gemini.ts` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | client | no | `.env.local`, Vercel | `components/reminders/push-permission-banner.tsx`, `lib/push.ts` |
| `VAPID_PRIVATE_KEY` | server | yes | `.env.local`, Vercel | `lib/push.ts` saja |
| `VAPID_SUBJECT` | server | no | `.env.local`, Vercel | `lib/push.ts` (`mailto:` alamat owner atau URL https, bukan localhost) |
| `CRON_SECRET` | server | yes | `.env.local`, Vercel Production + Vault `cron_secret` | `app/api/cron/reminders/route.ts` |
| `GEMINI_FAKE` | server, hanya test | no | env Playwright | `lib/gemini.ts` (ditolak saat `VERCEL_ENV=production`) |

Supabase Vault per environment (dibuat manual dengan `select vault.create_secret('<nilai>', '<nama>')`, tidak di migrasi): `cron_secret`, `reminders_url` (`https://<domain-produksi>/api/cron/reminders`; lokal: `http://host.docker.internal:3000/api/cron/reminders`).

`.env.example` berisi semua nama di atas tanpa nilai. `.env.local` ada di `.gitignore`.

**Local setup:**
1. Cek Node: `node -v` menampilkan `v26.x` (mesin ini: v26.13.1).
2. Install dependency: `npm ci`
3. Jalankan Docker Desktop, lalu: `npx supabase start`
4. Salin env: `Copy-Item .env.example .env.local` (PowerShell) atau `cp .env.example .env.local` (Git Bash).
5. Isi nilai Supabase lokal dari: `npx supabase status -o env`
6. Buat kunci VAPID: `npx web-push generate-vapid-keys`, lalu isi `NEXT_PUBLIC_VAPID_PUBLIC_KEY` dan `VAPID_PRIVATE_KEY`.
7. Buat `CRON_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
8. Terapkan migrasi dan seed: `npm run db:reset`
9. Jalankan app: `npm run dev`, buka `http://localhost:3000`, masuk dengan user seed lokal (README).
10. Cek semua: `npm run verify`, lalu `npm run test:db`, lalu `npm run test:e2e`.

---

## 7. Phases

### Phase 0: Fondasi

**Goal:** Repo berisi app Next.js kosong yang lolos lint, type check, test, dan build secara lokal, dengan skema Supabase ber-RLS dan arah desain yang disetujui, ter-deploy ke Vercel preview.
**Covers:** 5.1 (RLS, secrets, headers, supply chain), 5.2 (constraint), 5.3 (DESIGN.md), 5.6 (harness), 5.7; prasyarat US1 sampai US11.
**Entry:** Rencana ini disetujui owner. Docker Desktop terpasang. Owner siap membuat akun GitHub repo, Supabase, Vercel.

- [x] **T0.1** Cek ulang semua versi stack dan library di bagian 3 pada hari mulai · Size S
  - Files: `.claude/docs/devplan/devplan-tensikami.md` (bagian 3)
  - Refs: PRD §11 "Jalankan npm show <pkg> version saat scaffold"
  - Skills: `ponytail:ponytail`
  - Verify: `npm view <pkg> version` untuk setiap baris bagian 3, schedule.json Node, support policy Next.js, dan `npm view typescript-eslint peerDependencies` dijalankan; hasil dan perubahan versi tercatat di log; jika typescript-eslint sudah mendukung TS 7, catat sebagai opsi upgrade (bukan otomatis).
- [x] **T0.2** Scaffold Next.js 16.4.6 di root repo dan pin versi · Size S
  - Files: `package.json`, `package-lock.json`, `.nvmrc`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx`, `.gitignore`, `.env.example`
  - Refs: PRD §11, §12
  - Skills: `react-expert`
  - Verify: `npx create-next-app@16.4.6 . --ts --app --tailwind --eslint --no-src-dir --import-alias "@/*" --use-npm` (jika folder `.claude` membuat CLI menolak: scaffold di folder kosong lalu pindahkan, catat di log); `package.json` punya `"engines": { "node": "26.x" }`, versi persis tanpa `^` untuk `next`, `react`, `react-dom`, `typescript`; `.nvmrc` berisi `26`; `npm run build` exit 0.
- [x] **T0.3** Pasang tooling dan script bagian 3 · Size M
  - Files: `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `vitest.config.ts`, `playwright.config.ts`, `package.json` (scripts)
  - Refs: PRD §11 Testing; rencana D3, D27
  - Skills: `ponytail:ponytail`
  - Verify: `eslint.config.mjs` memakai `eslint-config-next/core-web-vitals` dan aturan `jsx-a11y` strict; `vitest.config.ts` punya project `unit` (`lib/**/*.test.ts`) dan `db` (`tests/db/**/*.test.ts`), alias `@` ke root; `playwright.config.ts` punya project `chromium-mobile` (360x800) dan `webkit-iphone`, `webServer` menjalankan `npm run start`; `npm run verify` exit 0; 1 test contoh di `lib/smoke.test.ts` lolos lalu dihapus.
- [x] **T0.4** Script pemeriksa secret di bundle client · Size S
  - Files: `scripts/check-bundle.mjs`, `package.json`
  - Refs: PRD §13 US6 "GEMINI_API_KEY tidak ada di bundle client", US11 secret key
  - Skills: `owasp-security`
  - Verify: dengan secret palsu `TEST_SECRET_PLANTED` ditaruh sementara di komponen client, `npm run build && npm run check:bundle` exit 1 dan menyebut nama file; setelah dihapus exit 0.
- [x] **T0.5** Gerbang kualitas lokal, tanpa CI (menggantikan CI GitHub Actions, D29) · Size S
  - Files: tidak ada (workflow `.github/workflows/ci.yml` dihapus)
  - Refs: 5.1 dependency hygiene
  - Skills: `owasp-security`
  - Verify: `npm ci`, `npm run verify`, dan `npm audit --audit-level=high` dijalankan lokal dengan exit 0 dan hasilnya dicatat di log; direktori `.github/` tidak ada; owner menjalankan perintah itu sebelum commit terakhir tiap fase.
- [x] **T0.6** Supabase lokal dan konfigurasi Auth · Size S
  - Files: `supabase/config.toml`
  - Refs: PRD §3 Auth, §13 US1 "Sign-up via API Supabase ditolak"
  - Skills: `postgres-pro`
  - Verify: `npx supabase init`; `config.toml` berisi `[auth] enable_signup = false`, `[auth.email] enable_signup = false`, `minimum_password_length = 8`, `site_url = "http://localhost:3000"`; `npx supabase start` sukses; `node -e "fetch(process.env.U+'/auth/v1/signup',{method:'POST',headers:{apikey:process.env.K,'Content-Type':'application/json'},body:JSON.stringify({email:'x@contoh.invalid',password:'Abcdefgh123'})}).then(async r=>console.log(r.status,await r.text()))"` (U, K dari `supabase status`) mencetak status 4xx dengan pesan sign-up tidak diizinkan.
- [x] **T0.7** Migrasi `0001_init.sql` bagian tabel · Size M
  - Files: `supabase/migrations/<timestamp>_0001_init.sql`
  - Refs: PRD §8 Data Models, rencana 5.2 integritas, D20
  - Skills: `postgres-pro`
  - Verify: tabel `app_users`, `profiles`, `readings`, `reminders`, `push_subscriptions`, `ai_insights`, `login_attempts` dengan semua check constraint 5.2; index `readings (profile_id, measured_at desc)`, `profiles (owner_id)`, `reminders (owner_id)`, `push_subscriptions (owner_id)`, `ai_insights (profile_id, created_at desc)`, `login_attempts (username, attempted_at desc)`; trigger `updated_at`; trigger `weight_updated_at` (set `now()` hanya saat `weight_kg` berubah); trigger setelah insert `app_users` membuat 1 profil (`full_name` = `nickname` = `display_name`); `npm run db:reset` exit 0.
- [x] **T0.8** Harness test DB · Size S
  - Files: `tests/db/helpers.ts`, `vitest.config.ts`
  - Refs: PRD §13 US3 "uji RLS dengan 2 akun"
  - Skills: `superpowers:test-driven-development`
  - Verify: helper `createTestUser(username)` (admin API lokal + insert `app_users`), `clientAs(user)` (client publishable dengan sesi user), `adminClient()`; `npm run test:db` menjalankan 1 test yang membuat 2 user dan membersihkannya, exit 0.
- [x] **T0.9** RLS, `is_admin()`, column grant, dan test 2 user · Size M
  - Files: `supabase/migrations/<timestamp>_0001_init.sql` (sebelum di-push ke remote) atau migrasi baru jika sudah di-push, `tests/db/rls.test.ts`, `tests/db/constraints.test.ts`, `tests/db/triggers.test.ts`
  - Refs: PRD §8 RLS, Trigger; rencana 5.1 Access control, D7
  - Skills: `postgres-pro`, `owasp-security`
  - Verify: `npm run test:db` lolos: user B tidak bisa select/insert/update/delete baris user A di setiap tabel; admin tidak bisa membaca `profiles`/`readings`/`ai_insights` user A; update `role` oleh user ditolak; `login_attempts` 0 baris untuk anon dan authenticated; profil default terbentuk; `weight_updated_at` hanya berubah saat berat berubah; constraint menolak nilai di luar batas.
- [x] **T0.10** Client Supabase server dan admin + tipe · Size S
  - Files: `lib/supabase/server.ts`, `lib/supabase/admin.ts`, `lib/database.types.ts`, `package.json`
  - Refs: PRD §12; rencana D4, D5
  - Skills: `react-expert`, `owasp-security`
  - Verify: `server.ts` memakai `createServerClient` dengan `cookies()` dan menimpa opsi cookie menjadi `httpOnly: true, secure: true, sameSite: 'lax'`; `admin.ts` diawali `import 'server-only'` dan memakai `SUPABASE_SECRET_KEY` dengan `auth: { persistSession: false }`; `npm run db:types` menghasilkan `lib/database.types.ts`; `npm run typecheck` exit 0; mengimpor `admin.ts` dari komponen `'use client'` membuat `npm run build` gagal (dicoba lalu dikembalikan).
- [x] **T0.11** Header keamanan statis dan header `sw.js` · Size S
  - Files: `next.config.ts`, `e2e/headers.spec.ts`
  - Refs: modern-web-guidance `security`, Next.js PWA guide; rencana D25
  - Skills: `modern-web-guidance:modern-web-guidance`, `owasp-security`
  - Verify: semua respons punya `Strict-Transport-Security: max-age=300` (dinaikkan di T9.2), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`; `/sw.js` punya `Content-Type: application/javascript; charset=utf-8` dan `Cache-Control: no-cache, no-store, must-revalidate`; `npx playwright test e2e/headers.spec.ts` lolos.
- [x] **T0.12** Buat `DESIGN.md` dari PRD dan minta persetujuan owner · Size M
  - Files: `DESIGN.md`
  - Refs: PRD §6 Design Read, Design Direction; antislop R-37, R-29, R-25
  - Skills: `antislop`, `antislop-ui`, `antislop-human`, `ui-ux-pro-max`, `dataviz`
  - Verify: `DESIGN.md` berisi baris `Dial: ENERGY 1 / RHYTHM 1 / MOTION 1`, identity motif, Plus Jakarta Sans + alasan, palet hex terang dan gelap (netral hangat, teal tua, 4 warna kategori + warna teks di atasnya, border, fokus), skala tipe (dasar 17px), spasi, radius, aturan ikon Phosphor; setiap pasangan teks/latar dan non-teks punya output `contrast-check.py` (PASS) tertempel; owner menyetujui, persetujuan dicatat di log dengan tanggal.
- [x] **T0.13** Token desain, font, tema, dan base layer a11y · Size M
  - Files: `app/globals.css`, `app/layout.tsx`, `components/shell/theme-provider.tsx`
  - Refs: PRD §6, §10 Tema; rencana 5.3, 5.4, D24
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop-ui`, `antislop-human`
  - Verify: token Tailwind v4 `@theme` + variabel CSS untuk terang dan `.dark`; `next/font/google` Plus Jakarta Sans; `body` 17px; `<html lang="id">`; `<meta name="text-scale" content="scale">`; base layer `cursor: pointer`/`not-allowed`, `:focus-visible` ring sesuai DESIGN.md, transisi di dalam `prefers-reduced-motion: no-preference`; ThemeProvider `attribute="class"`, `defaultTheme="system"`, `nonce`; halaman uji menampilkan `0123456789` dan `1111111111` dengan lebar sama saat `tabular-nums` (screenshot di log; jika font tidak punya `tnum`, catat dan tanya owner).
- [x] **T0.14** shadcn init dengan Phosphor dan komponen minimal · Size S
  - Files: `components.json`, `components/ui/dropdown-menu.tsx`, `components/ui/popover.tsx`, `components/ui/switch.tsx`, `components/ui/sonner.tsx`, `lib/utils.ts`
  - Refs: PRD §11 Styling; rencana D13, D14, D19
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop-ui`
  - Verify: `npx shadcn@4.23.1 init` lalu `add dropdown-menu popover switch sonner`; `components.json` `iconLibrary` diset ke Phosphor jika didukung, jika tidak jalankan `npx shadcn@4.23.1 migrate icons` atau ganti impor manual; `npm ls lucide-react tw-animate-css` tidak menemukan paket; `npm run verify` exit 0.
- [x] **T0.15** Remote: Supabase, Vercel, dan deploy preview · Size M
  - Files: `README.md` (bagian Setup remote)
  - Refs: PRD §15 langkah 2, 3; rencana 6, D26, A6
  - Skills: `postgres-pro`
  - Verify: owner membuat project Supabase `tensikami-prod` (Singapura) dan, jika slot ada, `tensikami-staging`; sign-up dimatikan di dashboard Authentication; `npx supabase link --project-ref <ref>` lalu `npx supabase db push` sukses; `select version()` dicatat (mengisi baris PostgreSQL bagian 3); tes sign-up remote (perintah T0.6) ditolak; project Vercel terhubung repo, Node 26.x, region `sin1`, env Preview diisi; URL preview membalas 200 di balik Vercel Authentication; Security Advisor dashboard Supabase 0 error (screenshot di `docs/evidence/`).

**Exit gate** (all must pass and be logged):
- [x] `npm run verify` exit 0 dan `npm run test:db` exit 0 di lokal; `npm audit --audit-level=high` exit 0
- [x] Standar di Covers punya bukti: RLS test 2 user lolos, `check:bundle` terbukti mendeteksi secret palsu, header lolos
- [x] `DESIGN.md` disetujui owner (tanggal di log)
- [x] Review: `ponytail:ponytail-review` atas migrasi dan config; `postgres-pro` review migrasi; temuan diperbaiki atau dicatat
- [x] Preview Vercel membalas 200; `npx supabase db push` ke remote sukses

### Phase 1: Login dan sesi

**Goal:** Pengguna masuk dengan username dan password, melihat Beranda profil default, dan bisa keluar serta mengganti tema.
**Covers:** US1; D4, D5, D20, D22 (bagian keluar), D24, D25.
**Entry:** Exit gate fase 0 lolos.

- [x] **T1.1** Skema dan helper auth · Size S
  - Files: `lib/schemas.ts`, `lib/auth.ts`, `lib/auth.test.ts`
  - Refs: PRD §3 Auth, §8 `username`, §13 US1 "Username dinormalisasi ke lowercase dan di-trim", "/login?next=<path>"
  - Skills: `superpowers:test-driven-development`, `owasp-security`
  - Verify: `npm test -- lib/auth.test.ts` lolos (normalisasi, regex `^[a-z0-9_]{3,20}$`, `toSyntheticEmail`, `safeNext`).
- [x] **T1.2** Aksi `signIn` dengan throttle dan pemetaan error · Size M
  - Files: `lib/actions/auth.ts`, `lib/data/auth.ts`, `tests/db/auth.test.ts`
  - Refs: PRD §9 `signIn`, §13 US1; rencana D20
  - Skills: `owasp-security`, `react-expert`, `antislop-copywriting`
  - Verify: `npm run test:db -- tests/db/auth.test.ts` lolos: kredensial salah membalas "Username atau password salah" (sama untuk username tidak ada); akun `is_active=false` atau ter-ban membalas "Akun dinonaktifkan. Hubungi admin." dan sesi tidak tersisa; percobaan gagal ke-6 dalam 15 menit membalas "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit." tanpa memanggil Supabase Auth; sukses membalas `{ ok: true }`.
- [x] **T1.3** Halaman Login · Size M
  - Files: `app/(auth)/login/page.tsx`, `components/auth/login-form.tsx`, `e2e/login.spec.ts`
  - Refs: PRD §6 Login, §7 LoginForm, §13 US1
  - Skills: `modern-web-guidance:modern-web-guidance` (`forms`, `autofill-sign-in-form`), `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: `npm run test:e2e -- e2e/login.spec.ts` lolos: field "Username" (`autocomplete="username"`, tanpa autocapitalize/autocorrect/spellcheck) dan "Password" (`autocomplete="current-password"`), tombol "Masuk", teks "Lupa password? Hubungi admin.", tidak ada link daftar; login benar membuka `/` berisi nama profil default; login salah menampilkan pesan PRD dan fokus kembali ke field; Delivery Gate antislop PASS.
- [x] **T1.4** `proxy.ts`: refresh sesi, guard, CSP nonce · Size M
  - Files: `proxy.ts`, `app/layout.tsx`, `e2e/login.spec.ts`, `e2e/headers.spec.ts`
  - Refs: PRD §10 Sesi auth, §13 US1 "Mengakses route (app) tanpa sesi mengarahkan ke /login?next=<path>"; rencana D5, D25
  - Skills: `owasp-security`, `react-expert`
  - Verify: tanpa sesi, `/akun` diarahkan ke `/login?next=%2Fakun` lalu setelah login kembali ke `/akun`; user bersesi yang membuka `/login` diarahkan ke `/`; setiap respons HTML punya `Content-Security-Policy` dengan nonce baru per request (2 request, nonce berbeda); console browser tanpa pelanggaran CSP saat click-through; matcher mengecualikan `_next/static`, `_next/image`, `icons`, `fonts`, `manifest.webmanifest`, `sw.js`, `offline`.
- [x] **T1.5** AppShell: header, BottomNav, side rail · Size M
  - Files: `app/(app)/layout.tsx`, `components/shell/app-shell.tsx`, `components/shell/bottom-nav.tsx`, `e2e/a11y.spec.ts`
  - Refs: PRD §6 Navigasi mobile, §7 AppShell, BottomNav
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `react-expert`
  - Verify: header dengan wordmark teks "TensiKami"; nav hanya berisi halaman yang sudah ada (Beranda, Akun); `aria-current="page"` di item aktif; ikon Phosphor `aria-hidden` dengan label teks; skip link ke `main`; di 360px dan 320px `document.documentElement.scrollWidth <= innerWidth`; axe 0 serious/critical di kedua tema; Delivery Gate PASS.
- [x] **T1.6** Beranda awal dengan empty state profil default · Size S
  - Files: `app/(app)/page.tsx`, `lib/data/profiles.ts`
  - Refs: PRD §13 US1 "membuka Beranda dengan profil default", §6 Empty state Beranda
  - Skills: `react-expert`, `antislop`, `antislop-ui`
  - Verify: Beranda menampilkan "Belum ada pengukuran untuk <nama profil>." untuk profil default; tombol "Catat pengukuran pertama" belum dirender sampai T2.9 (R-26); `e2e/login.spec.ts` lolos.
- [x] **T1.7** Halaman Akun: keluar dan tema · Size M
  - Files: `app/(app)/akun/page.tsx`, `components/shell/theme-toggle.tsx`, `app/keluar/route.ts`, `e2e/akun.spec.ts`
  - Refs: PRD §6 Akun, §7 ThemeToggle, §9 `signOut`; rencana D22, D24
  - Skills: `modern-web-guidance:modern-web-guidance` (`dark-mode-toggle`), `antislop`, `antislop-ui`, `antislop-human`, `owasp-security`
  - Verify: radio group "Tema" dengan Sistem / Terang / Gelap; pilihan bertahan setelah reload; "Keluar" adalah `<form method="post" action="/keluar">`; `app/keluar/route.ts` menolak `Origin` yang bukan host sendiri (403), memanggil `signOut`, membalas `Clear-Site-Data: "cache", "cookies"` dan redirect 303 ke `/login`; setelah keluar, tombol back tidak menampilkan data (halaman meminta login); axe lolos kedua tema; Delivery Gate PASS.
- [x] **T1.8** Seed lokal dan bootstrap admin produksi · Size S
  - Files: `supabase/seed.sql`, `README.md`
  - Refs: PRD §12 `seed.sql`, §14 Risk "Dokumentasikan cara reset admin pertama via SQL di README"
  - Skills: `postgres-pro`
  - Verify: `npm run db:reset` membuat admin lokal dan 2 user lokal (password khusus dev, tertulis di README bagian Lokal, tidak pernah dipakai di remote); README punya langkah produksi: owner membuat user di Dashboard Authentication > Add user (auto confirm, email `<username>@<USERNAME_EMAIL_DOMAIN>`), lalu SQL `insert into public.app_users (id, username, display_name, role) values (...)`; owner menjalankannya di `tensikami-prod` dan login di preview berhasil (dicatat).

**Exit gate** (all must pass and be logged):
- [x] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0
- [x] Semua AC US1 dicentang dengan bukti (bagian 8)
- [x] `owasp-security` review + `sentry-security-review` atas auth, proxy, cookie; `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion; cek `modern-web-guidance` (`forms`, `dark-mode-toggle`, `security`)
- [x] Deploy produksi: login, buka Akun, ganti tema, keluar, akses `/akun` tanpa sesi diarahkan ke login (deviasi: produksi, bukan Preview, lihat log)

### Phase 2: Catat dan riwayat

**Goal:** Pengguna mencatat SYS, DIA, PULSE dalam hitungan detik dan bisa melihat, mengubah, serta menghapus riwayat.
**Covers:** US2, US3; D6, D13, D14.
**Entry:** Exit gate fase 1 lolos.

- [x] **T2.1** `lib/bp.ts` bagian 1: kategori, periode default, tensi sangat tinggi · Size S
  - Files: `lib/bp.ts`, `lib/bp.test.ts`
  - Refs: PRD §6 Kategori per pengukuran, §8 `period`, §6 Peringatan tensi sangat tinggi, §13 US5 nilai uji kategori
  - Skills: `superpowers:test-driven-development`
  - Verify: `npm test -- lib/bp.test.ts` lolos dengan nilai di 5.6.
- [x] **T2.2** Skema input pengukuran · Size S
  - Files: `lib/schemas.ts`, `lib/schemas.test.ts`
  - Refs: PRD §13 US2 Validasi, §8 Reading
  - Skills: `superpowers:test-driven-development`
  - Verify: `npm test -- lib/schemas.test.ts` lolos; pesan per field berbahasa Indonesia.
- [x] **T2.3** Resolver profil aktif · Size S
  - Files: `lib/data/active-profile.ts`
  - Refs: PRD §10 Profil aktif "URL ?p=<id> + cookie last_profile"
  - Skills: `react-expert`
  - Verify: urutan `?p=` (jika milik user) lalu cookie `last_profile` lalu profil pertama; `?p=` milik akun lain diabaikan (RLS mengembalikan kosong); diuji di `e2e/catat.spec.ts` dan `e2e/profil.spec.ts` (T3.5).
- [x] **T2.4** Aksi create/update/delete reading + cek duplikat · Size M
  - Files: `lib/actions/readings.ts`, `lib/data/readings.ts`, `tests/db/readings.test.ts`
  - Refs: PRD §9 Server Actions, §13 US2 edge case duplikat ±2 menit, US3 RLS
  - Skills: `owasp-security`, `react-expert`
  - Verify: `npm run test:db -- tests/db/readings.test.ts` lolos: input invalid ditolak zod; insert dengan pengukuran lain ±2 menit membalas `needsConfirm` kecuali `confirmDuplicate` atau `seq=2`; user B tidak bisa update/delete reading user A; `updated_at` berubah saat update.
- [x] **T2.5** ReadingForm: field inti dan perilaku validasi · Size M
  - Files: `components/readings/reading-form.tsx`, `e2e/catat.spec.ts`
  - Refs: PRD §6 Interaction Model langkah 3, 5; §13 US2 field, keyboard angka, waktu ukur
  - Skills: `modern-web-guidance:modern-web-guidance` (`forms`, `validate-input-after-interaction`, `accessible-error-announcement`), `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `react-expert`
  - Verify: urutan SYS, DIA, PULSE dengan label persis "SYS (mmHg)", "DIA (mmHg)", "PULSE (/menit)"; `type="text" inputmode="numeric" enterkeyhint="next"` tanpa auto-advance; waktu ukur default sekarang di zona akun dan > 5 menit ke depan ditolak; error tampil setelah blur atau submit, terhubung `aria-describedby`, fokus ke field invalid pertama saat submit; tombol "Simpan pengukuran"; `e2e/catat.spec.ts` lolos; Delivery Gate PASS.
- [x] **T2.6** ReadingForm: opsi lanjutan, periode otomatis, BpCategoryChip · Size M
  - Files: `components/readings/reading-form.tsx`, `components/readings/bp-category-chip.tsx`
  - Refs: PRD §13 US2 opsi lanjutan, periode, chip; rencana D14
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-human`, `react-expert`
  - Verify: `<details>` "Opsi lanjutan" tertutup default berisi checkbox "Manset terpasang benar (ikon OK)", "Detak tidak teratur terdeteksi", radio Lengan (Kiri / Kanan), radio "Sudah minum obat tensi" (Ya / Tidak), "Catatan" maks 500 karakter dengan penghitung; Periode (Pagi / Malam / Lainnya) terisi dari jam ukur dan berhenti mengikuti jam setelah user memilih sendiri; chip muncul saat SYS dan DIA valid dengan label teks kategori dan Popover "Acuan klasifikasi klinik PERHI 2021. Satu kali ukur bukan diagnosis." yang terbuka dengan tap dan Enter; Delivery Gate PASS.
- [x] **T2.7** MeasurementGuide · Size S
  - Files: `components/readings/measurement-guide.tsx`
  - Refs: PRD §6 Panduan ukur, §13 US2 "terbuka otomatis di 3 kunjungan pertama"
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-copywriting`
  - Verify: `<details>` berisi checklist persis PRD §6; terbuka di kunjungan 1 sampai 3 ke Catat (penghitung di `localStorage`, tanpa data pribadi), tertutup di kunjungan ke-4 (`e2e/catat.spec.ts`).
- [x] **T2.8** Alur halaman Catat · Size M
  - Files: `app/(app)/catat/page.tsx`, `components/readings/catat-flow.tsx`, `components/shell/offline-banner.tsx`, `components/shell/confirm-dialog.tsx`, `e2e/catat.spec.ts`
  - Refs: PRD §6 Interaction Model langkah 6 sampai 9, Error state, Peringatan tensi sangat tinggi; §13 US2
  - Skills: `modern-web-guidance:modern-web-guidance` (`dialog`, `persistent-toast-notifications`), `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: `e2e/catat.spec.ts` lolos: simpan sukses mengarahkan ke Beranda dengan toast "Tersimpan" berisi aksi "Catat pengukuran ke-2" (tidak hilang otomatis, punya tombol tutup); aksi membuka `/catat?p=<id>&seq=2&period=<p>&arm=<a>&at=<+1 menit>`; di `seq=2` selisih SYS > 10 mmHg dari pengukuran sebelumnya di sesi menampilkan "Selisih lebih dari 10 mmHg. Disarankan ukur sekali lagi."; duplikat ±2 menit membuka dialog "Sepertinya sudah tercatat. Simpan lagi?" kecuali `seq=2`; nilai ≥ 180 atau ≥ 110 menampilkan dialog peringatan IGD (teks PRD §6) setelah simpan sebelum pindah ke Beranda; gagal jaringan (route diblokir di test) menampilkan "Gagal menyimpan. Coba lagi." di atas tombol + "Coba lagi" dengan isian utuh; offline menampilkan banner PRD dan menonaktifkan tombol simpan; tombol "Menyimpan…" nonaktif selama proses; Delivery Gate PASS.
- [x] **T2.9** LatestReadingCard dan tombol empty state Beranda · Size S
  - Files: `components/readings/latest-reading-card.tsx`, `app/(app)/page.tsx`
  - Refs: PRD §6 Kartu pengukuran terakhir, Identity motif; §13 US2 "data baru tampil di kartu terakhir"
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-human`, `react-expert`
  - Verify: angka besar `120/80` tabular dengan `64 bpm` di bawahnya, chip kategori, waktu relatif Indonesia; tanpa data: tombol "Catat pengukuran pertama" ke `/catat`; setelah simpan, kartu menampilkan nilai baru (`e2e/catat.spec.ts`).
- [x] **T2.10** Halaman Riwayat: daftar, filter rentang, state · Size M
  - Files: `app/(app)/riwayat/page.tsx`, `app/(app)/riwayat/loading.tsx`, `app/(app)/riwayat/error.tsx`, `components/readings/reading-list.tsx`, `e2e/riwayat.spec.ts`
  - Refs: PRD §6 Riwayat, §10 Rentang, §13 US3
  - Skills: `modern-web-guidance:modern-web-guidance` (`responsive-table`), `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `react-expert`
  - Verify: dikelompokkan per tanggal lokal, terbaru dulu, default 30 hari; filter 7 / 30 / 90 / tanggal kustom tersimpan di URL; baris: jam, `SYS/DIA`, PULSE, chip, ikon detak tidak teratur dengan teks alternatif "Detak tidak teratur"; kosong: "Tidak ada pengukuran di rentang ini." + "Lihat semua" (menghapus filter rentang); skeleton saat loading; Delivery Gate PASS.
- [x] **T2.11** Ubah dan hapus pengukuran · Size M
  - Files: `app/(app)/riwayat/[id]/edit/page.tsx`, `components/readings/reading-list.tsx`, `components/shell/confirm-dialog.tsx`, `e2e/riwayat.spec.ts`
  - Refs: PRD §13 US3 "Ubah membuka form terisi", "Hapus meminta konfirmasi, lalu baris hilang tanpa reload penuh"; §6 Hapus pengukuran
  - Skills: `modern-web-guidance:modern-web-guidance` (`dialog`), `antislop`, `antislop-human`, `react-expert`
  - Verify: edit membuka ReadingForm terisi, simpan memperbarui `updated_at`; id milik akun lain memberi 404; hapus membuka `<dialog>` dengan fokus awal di "Batal", Escape menutup, konfirmasi menghapus baris tanpa navigasi penuh; `e2e/riwayat.spec.ts` lolos; Delivery Gate PASS.
- [x] **T2.12** BottomNav menambah Catat dan Riwayat · Size S
  - Files: `components/shell/bottom-nav.tsx`
  - Refs: PRD §6 Navigasi mobile
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop-ui`, `antislop-layoutmobile`
  - Verify: Catat di tengah sebagai aksi utama; tautan nav mempertahankan `?p=`; semua tujuan membalas 200; tap target ≥ 48px (`e2e/a11y.spec.ts`).
- [x] **T2.13** Ukur waktu catat di HP nyata · Size S
  - Files: `docs/evidence/catat-timing.md`
  - Refs: PRD §2 Success Metrics "≤ 20 detik di HP"
  - Skills: `superpowers:verification-before-completion`
  - Verify: 5 kali stopwatch dari ikon app (atau tab browser sebelum fase 6) sampai toast "Tersimpan" di preview deploy; median ≤ 20 s dicatat di log; jika gagal, catat penyebab sebagai task perbaikan sebelum exit gate.

**Exit gate** (all must pass and be logged):
- [x] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0
- [x] Semua AC US2 dan US3 dicentang dengan bukti
- [x] `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion; cek `modern-web-guidance` (`forms`, `dialog`, `persistent-toast-notifications`, `responsive-table`)
- [x] Preview deploy: catat 2 pengukuran berurutan dengan "Catat pengukuran ke-2", ubah 1, hapus 1, cek dengan keyboard saja

### Phase 3: Profil

**Goal:** Pengguna mengelola profil anggota keluarga dan berpindah profil, dengan data terpisah per profil.
**Covers:** US4.
**Entry:** Exit gate fase 2 lolos.

- [x] **T3.1** `lib/profile.ts`: umur, IMT, label IMT, nama panggilan, desimal · Size S
  - Files: `lib/profile.ts`, `lib/profile.test.ts`
  - Refs: PRD §8 Nilai turunan, §13 US4 "unit test untuk umur ... dan IMT (contoh 170 cm, 65 kg = 22,5)"
  - Skills: `superpowers:test-driven-development`
  - Verify: `npm test -- lib/profile.test.ts` lolos dengan nilai di 5.6; label IMT dihitung dari IMT yang sudah dibulatkan 1 desimal.
- [x] **T3.2** Skema dan aksi profil · Size M
  - Files: `lib/schemas.ts`, `lib/actions/profiles.ts`, `lib/data/profiles.ts`, `tests/db/profiles.test.ts`
  - Refs: PRD §9 profiles "Minimal 1 profil per akun", §13 US4 validasi, hapus
  - Skills: `owasp-security`, `react-expert`
  - Verify: `npm run test:db -- tests/db/profiles.test.ts` lolos: validasi tanggal lahir (≥ 1900, tidak di masa depan), tinggi 50 sampai 250, berat 2 sampai 300, 1 desimal koma atau titik; hapus profil terakhir ditolak; hapus butuh nama panggilan yang cocok (dicek server); pengukuran ikut terhapus; user B tidak bisa mengubah profil user A.
- [x] **T3.3** ProfileForm (dialog) · Size M
  - Files: `components/profiles/profile-form.tsx`, `e2e/profil.spec.ts`
  - Refs: PRD §7 ProfileForm, §13 US4 form, `inputmode="decimal"`, umur dan IMT read-only
  - Skills: `modern-web-guidance:modern-web-guidance` (`dialog`, `forms`), `antislop`, `antislop-ui`, `antislop-human`, `react-expert`
  - Verify: field Nama lengkap (wajib), Nama panggilan (wajib, terisi dari kata pertama nama lengkap selama belum diubah user), Jenis kelamin radio (Laki-laki / Perempuan), Tanggal lahir `type="date" min="1900-01-01" max=<hari ini>`, Tinggi badan dan Berat badan `inputmode="decimal"` dengan satuan "cm" dan "kg" terlihat; Umur dan IMT + label tampil read-only setelah field terkait terisi; `e2e/profil.spec.ts` lolos; Delivery Gate PASS.
- [x] **T3.4** Halaman Profil · Size M
  - Files: `app/(app)/profil/page.tsx`, `components/profiles/profile-list.tsx`, `components/shell/confirm-dialog.tsx`, `e2e/profil.spec.ts`
  - Refs: PRD §6 Profil, §13 US4 hapus, profil terakhir, ajakan lengkapi data
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: daftar (nama panggilan, umur, kelengkapan); "Tambah profil", ubah, hapus dengan dialog yang meminta mengetik nama panggilan; profil terakhir: tombol hapus nonaktif dengan alasan terlihat; profil dengan jenis kelamin, tanggal lahir, tinggi, atau berat kosong menampilkan "Lengkapi data diri agar analisis AI lebih akurat." + "Lengkapi data"; `e2e/profil.spec.ts` lolos; Delivery Gate PASS.
- [x] **T3.5** ProfileSwitcher dan persistensi profil aktif · Size S
  - Files: `components/profiles/profile-switcher.tsx`, `components/shell/app-shell.tsx`, `app/(app)/akun/page.tsx`
  - Refs: PRD §6 Profil aktif, §7 ProfileSwitcher, §13 US4 "ProfileSwitcher menampilkan nama panggilan", "Profil aktif tetap sama setelah aplikasi ditutup"
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop-ui`, `antislop-human`, `react-expert`
  - Verify: chip nama panggilan + DropdownMenu berisi profil dan tautan "Kelola profil" ke `/profil`; Akun juga menaut ke `/profil`; memilih profil mengubah `?p=` dan cookie `last_profile`; data Beranda, Riwayat, Catat berganti; konteks browser baru tanpa `?p=` membuka profil terakhir (`e2e/profil.spec.ts`).

**Exit gate** (all must pass and be logged):
- [x] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0
- [x] Semua AC US4 dicentang dengan bukti
- [x] `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion; cek `modern-web-guidance` (`dialog`, `forms`)
- [x] Preview deploy: buat profil "Bapak", catat untuk Bapak, pindah ke profil sendiri, data terpisah, tutup dan buka ulang tetap di profil terakhir (deviasi: produksi, bukan Preview; lihat log)

### Phase 4: Dasbor

**Goal:** Chip kategori mengikuti PNPK 2026, lalu Beranda menampilkan grafik tren, rerata tensi rumah, dan ringkasan statistik per profil.
**Covers:** US2 (chip kategori, waktu ukur terhadap obat), US5; D8, D9, D31, D32.
**Entry:** Exit gate fase 3 lolos.

- [x] **T4.0** Klasifikasi kategori PNPK 2026 (D31) · Size S
  - Files: `lib/bp.ts`, `lib/bp.test.ts`, `components/readings/bp-category-chip.tsx`, `app/globals.css`, `DESIGN.md`, `e2e/catat.spec.ts`
  - Refs: PRD §6 Kategori per pengukuran (v1.2), §13 US2 chip, US5 unit test batas kategori; rencana D31; [referensi-pnpk-hipertensi-2026.md](../referensi-pnpk-hipertensi-2026.md) A1
  - Skills: `superpowers:test-driven-development`, `antislop-copywriting`, `antislop-human`
  - Verify: test diubah dulu dan gagal, lalu lolos: `npm test -- lib/bp.test.ts` dengan nilai D31 di 5.6; `BpCategory` = `normal | meningkat | derajat-1 | derajat-2`, label "Meningkat"; `isVeryHigh` tidak berubah; tooltip chip "Acuan klasifikasi klinik PNPK Hipertensi 2026. Satu kali ukur bukan diagnosis."; token `cat-meningkat` di `globals.css` dan DESIGN.md (hex sama, kontras tidak berubah); `grep -rn "normal-tinggi" app components lib e2e DESIGN.md` kosong; `npx playwright test e2e/catat.spec.ts` lolos; `npm run verify` exit 0.
- [x] **T4.0b** Waktu ukur terhadap obat (D32) · Size M
  - Files: `supabase/migrations/<timestamp>_0003_medication_timing.sql`, `lib/database.types.ts`, `lib/schemas.ts`, `lib/schemas.test.ts`, `lib/data/readings.ts`, `lib/actions/readings.test.ts`, `components/readings/reading-form.tsx`, `components/readings/measurement-guide.tsx`, `app/(app)/catat/page.tsx`, `app/(app)/riwayat/[id]/edit/page.tsx`, `tests/db/readings.test.ts`, `e2e/catat.spec.ts`
  - Refs: PRD §6 Catat, Panduan ukur; §8 `Reading.medicationTiming`; §13 US2 "kotak centang Saya minum obat tensi"; rencana D32, R41; [referensi-pnpk-hipertensi-2026.md](../referensi-pnpk-hipertensi-2026.md) A3 dan C2
  - Skills: `superpowers:test-driven-development`, `postgres-pro`, `modern-web-guidance:modern-web-guidance`, `antislop-ui`, `antislop-human`, `antislop-copywriting`
  - Verify: migrasi forward-only (tanpa mengubah `0001`); `tests/db/readings.test.ts` gagal dulu lalu lolos: `'sebelum'` dan `'sesudah'` diterima, `'lain'` ditolak oleh check, baris lama `medication_taken = true` menjadi `'sesudah'` dan `false` menjadi `null` (uji backfill di database kosong dengan baris contoh sebelum migrasi); `npm run test:db` exit 0; `lib/schemas.ts`: centang aktif tanpa pilihan ditolak dengan pesan "Pilih sebelum atau sesudah minum obat.", centang nonaktif menghasilkan `null`; `npm test -- lib/schemas.test.ts lib/actions/readings.test.ts` lolos; di form, mengganti centang menjadi nonaktif mengosongkan pilihan; form ubah (Riwayat) menampilkan centang dan pilihan dari data; `MEASUREMENT_STEPS` memuat "Pagi: 1 jam setelah bangun, sebelum sarapan. Malam: sebelum tidur." dan kalimat tentang kotak centang obat, tanpa urutan wajib; `grep -rn "medicationTaken\|medication_taken" app components lib tests e2e` kosong (kecuali migrasi lama); `npx playwright test e2e/catat.spec.ts` lolos; `npm run verify` exit 0; Delivery Gate PASS.
- [x] **T4.1** `lib/bp.ts` bagian 2: sesi, HBPM, statistik · Size M
  - Files: `lib/bp.ts`, `lib/bp.test.ts`
  - Refs: PRD §6 Rerata tensi rumah, Sesi pengukuran; §13 US5 unit test sesi, hari pertama, batas 3 hari; rencana D8, D9
  - Skills: `superpowers:test-driven-development`
  - Verify: `npm test -- lib/bp.test.ts` lolos dengan nilai di 5.6.
- [x] **T4.2** RangeTabs · Size S
  - Files: `components/dashboard/range-tabs.tsx`
  - Refs: PRD §7 RangeTabs "7 / 30 / 90 hari, tersimpan di URL"
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop-ui`, `antislop-human`
  - Verify: tautan `?range=7|30|90` dengan `aria-current`; `?p=` dipertahankan; tap target ≥ 48px.
- [x] **T4.3** BpChart · Size M
  - Files: `components/dashboard/bp-chart.tsx`, `e2e/beranda.spec.ts`
  - Refs: PRD §6 Grafik garis, §13 US5 grafik, garis acuan, tooltip, nilai sesi, 360px; §6 Accessibility Notes grafik
  - Skills: `dataviz`, `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `react-expert`
  - Verify: dimuat dengan `next/dynamic` (`ssr: false`) di balik skeleton bertinggi sama; garis SYS dan DIA per sesi; Switch "Tampilkan nadi" menambah PULSE; garis acuan 135 dan 85 berlabel "Batas tensi rumah"; tooltip: tanggal, jam, SYS/DIA, PULSE, "<n> pengukuran"; `accessibilityLayer` aktif; `aria-label` berisi rerata dan arah tren; warna dari token DESIGN.md di kedua tema; di 360px tanpa scroll horizontal (`e2e/beranda.spec.ts`); Delivery Gate PASS.
- [x] **T4.4** HomeBpCard dan StatsSummary · Size S
  - Files: `components/dashboard/home-bp-card.tsx`, `components/dashboard/stats-summary.tsx`
  - Refs: PRD §6 Kartu "Rerata tensi rumah", Ringkasan; §13 US5
  - Skills: `dataviz`, `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-copywriting`
  - Verify: rerata pagi, malam, gabungan; data kurang menampilkan persis "Butuh pengukuran minimal 3 hari (dianjurkan 7 hari) untuk rerata tensi rumah."; status persis salah satu dari tiga teks PRD §6 (D31): "Di bawah batas tensi rumah (135/85). Dalam rentang normal.", "Di bawah batas tensi rumah (135/85), tetapi di atas normal. Terus pantau.", atau "Di atas batas tensi rumah (135/85). Bawa data ini ke dokter."; ringkasan min, maks, jumlah, rerata nadi, rerata tekanan nadi.
- [x] **T4.5** Rakit Beranda dengan state lengkap · Size M
  - Files: `app/(app)/page.tsx`, `app/(app)/loading.tsx`, `app/(app)/error.tsx`, `e2e/beranda.spec.ts`
  - Refs: PRD §6 Beranda, Loading state; §13 US5 "Empty state dan skeleton loading sesuai Section 6"
  - Skills: `react-expert`, `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-layoutmobile`
  - Verify: satu query readings per request, nilai turunan dihitung di server dan diteruskan ke komponen; urutan kartu: pengukuran terakhir, RangeTabs, grafik, rerata tensi rumah, ringkasan; empty state profil; skeleton; error dengan "Coba lagi"; `e2e/beranda.spec.ts` lolos; Delivery Gate PASS.

**Exit gate** (all must pass and be logged):
- [x] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0
- [x] Semua AC US5 dicentang dengan bukti
- [x] `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion; cek `modern-web-guidance` (`performance`, `accessibility`); `dataviz` checklist
- [ ] Preview deploy: profil dengan data 7 hari menampilkan rerata; profil dengan 2 hari menampilkan pesan data belum cukup; grafik terbaca di HP 360px

### Phase 5: Ekspor PDF

**Goal:** Pengguna mengunduh PDF riwayat tensi profil dan rentang tertentu untuk dibawa ke dokter.
**Covers:** US7; D17, D18.
**Entry:** Exit gate fase 4 lolos.

- [x] **T5.1** Font PDF · Size S
  - Files: `public/fonts/PlusJakartaSans-Regular.ttf`, `public/fonts/PlusJakartaSans-SemiBold.ttf`, `public/fonts/PlusJakartaSans-Bold.ttf`, `public/fonts/OFL.txt`
  - Refs: PRD §6 Tipografi, §7 ReportDocument
  - Skills: `ponytail:ponytail`
  - Verify: file diambil dari repo resmi Tokotype (URL dan commit dicatat di log); `OFL.txt` ada; `Font.register` di T5.4 memuatnya tanpa error.
- [x] **T5.2** `lib/chart-geometry.ts` · Size S
  - Files: `lib/chart-geometry.ts`, `lib/chart-geometry.test.ts`
  - Refs: PRD §7 ReportDocument "grafik SVG"; rencana D18
  - Skills: `superpowers:test-driven-development`, `dataviz`
  - Verify: `npm test -- lib/chart-geometry.test.ts` lolos: skala y mencakup 135 dan 85, titik di batas area, data kosong dan 1 titik.
- [x] **T5.3** `lib/report.ts`: data laporan · Size M
  - Files: `lib/report.ts`, `lib/report.test.ts`
  - Refs: PRD §13 US7 blok Data Pasien, "Tidak diisi", blok HBPM + catatan metode, isi tabel, nama file
  - Skills: `superpowers:test-driven-development`
  - Verify: `npm test -- lib/report.test.ts` lolos: field kosong menjadi "Tidak diisi"; tanggal lahir + umur; berat + tanggal `weight_updated_at`; IMT; HBPM dengan jumlah hari dan sesi; catatan metode persis PRD; nama file `tensi-<nama-lengkap-slug>-<YYYYMMDD>-<YYYYMMDD>.pdf`; data AI tidak ada di struktur.
- [x] **T5.4** ReportDocument · Size M
  - Files: `components/export/report-document.tsx`
  - Refs: PRD §13 US7 isi PDF, keterangan kategori, footer, hitam-putih
  - Skills: `dataviz`, `antislop-copywriting`
  - Verify: halaman 1 berisi Data Pasien, Rerata Tensi Rumah (HBPM), rentang tanggal, tanggal cetak, ringkasan, grafik SYS/DIA (`Svg` dari T5.2); tabel (tanggal, jam, periode, lengan, SYS, DIA, PULSE, kategori, waktu ukur terhadap obat ("Sebelum obat", "Sesudah obat", "-"), catatan) dengan header berulang; teks "Kategori: klasifikasi TD klinik, PNPK Hipertensi Dewasa 2026 (Tabel 2, ESC 2024)." di bawah tabel (PRD v1.3); footer setiap halaman berisi nomor halaman dan "Dicatat mandiri oleh pasien menggunakan TensiKami. Bukan hasil pemeriksaan klinik."; kategori berupa teks; angka kolom rata kanan (react-pdf tidak mendukung `tnum`, lihat R17); PDF contoh dari data seed dibuka tanpa error.
- [x] **T5.5** Render di Web Worker, unduh, dan share · Size M
  - Files: `components/export/pdf.worker.ts`, `components/export/export-form.tsx`
  - Refs: PRD §6 Flow ekspor "diunduh atau dibuka lewat share sheet", §13 US7 "tanpa freeze UI lebih dari 1 detik"; rencana D17
  - Skills: `modern-web-guidance:modern-web-guidance` (`performance`), `react-expert`
  - Verify: `new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' })` menghasilkan Blob; jika Worker gagal, pesan "PDF gagal dibuat. Coba lagi." (fallback main thread dihapus, lihat log 2026-11-29 17:45); tombol "Menyiapkan PDF…" nonaktif selama proses; `navigator.canShare({ files })` true membuka share sheet, selain itu unduh lewat `<a download>`; `e2e/ekspor.spec.ts` menerima event download dengan nama file sesuai T5.3.
- [x] **T5.6** Halaman Ekspor dan tombol di Riwayat · Size M
  - Files: `app/(app)/riwayat/ekspor/page.tsx`, `components/export/export-form.tsx`, `app/(app)/riwayat/page.tsx`, `e2e/ekspor.spec.ts`
  - Refs: PRD §6 Ekspor PDF, §13 US7 pilih profil dan rentang, jumlah, 0 data
  - Skills: `modern-web-guidance:modern-web-guidance` (`forms`), `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: pilih profil; rentang 7 hari, 30 hari, 90 hari, atau tanggal dari sampai; jumlah pengukuran tampil sebelum unduh; 0 data: "Unduh PDF" nonaktif + "Tidak ada data di rentang ini."; tombol "Ekspor PDF" di header Riwayat menaut ke halaman ini; `@react-pdf/renderer` diimpor dinamis hanya di sini (DevTools Network `/catat` dan `/` tanpa chunk-nya); Delivery Gate PASS.
- [ ] **T5.7** Ukur performa PDF dan cek cetak hitam-putih · Size S
  - Files: `docs/evidence/pdf-performance.md`
  - Refs: PRD §2 "PDF 90 hari (± 180 pengukuran) ≤ 5 detik", §13 US7 hitam-putih
  - Skills: `superpowers:verification-before-completion`
  - Verify: akun uji preview dengan 180 pengukuran (dibuat lewat `lib/data/readings.ts` dari script lokal yang menargetkan staging, bukan produksi); 3 kali ukur di Android kelas menengah, semua ≤ 5 s dan tanpa long task > 1000 ms (remote DevTools); PDF dicetak atau dilihat grayscale, semua teks dan kategori terbaca; hasil di log.

**Exit gate** (all must pass and be logged):
- [ ] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0
- [ ] Semua AC US7 dicentang dengan bukti
- [ ] `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion; cek `modern-web-guidance` (`performance`, `forms`)
- [ ] Preview deploy: ekspor 30 hari untuk 2 profil berbeda, buka di HP, share ke aplikasi file

### Phase 6: Pengingat dan PWA

**Goal:** Pengguna memasang TensiKami di Layar Utama dan menerima pengingat ukur tepat waktu walau app tertutup.
**Covers:** US8, US9; D10, D11, D12, D22 (push), D23.
**Entry:** Exit gate fase 5 lolos. PRD AC US9 sudah disesuaikan owner (R4) atau keputusan D23 dicatat sebagai deviasi.

- [x] **T6.1** `lib/reminders.ts`: logika jatuh tempo · Size S
  - Files: `lib/reminders.ts`, `lib/reminders.test.ts`
  - Refs: PRD §9 Logika `/api/cron/reminders` langkah 2, §13 US8 "unit test untuk jendela 10 menit, pergantian hari, dan filter hari"
  - Skills: `superpowers:test-driven-development`
  - Verify: `npm test -- lib/reminders.test.ts` lolos; jadwal dihitung untuk hari ini dan kemarin di zona akun, jatuh tempo jika jadwal di `(now - 10 menit, now]`, hari jadwal ada di `days_of_week`, dan tanggal lokal jadwal ≠ `last_sent_date`.
- [x] **T6.2** Skema dan aksi pengingat · Size S
  - Files: `lib/schemas.ts`, `lib/actions/reminders.ts`, `lib/data/reminders.ts`, `tests/db/reminders.test.ts`
  - Refs: PRD §8 Reminder, §9 reminders, §13 US8
  - Skills: `owasp-security`, `react-expert`
  - Verify: `npm run test:db -- tests/db/reminders.test.ts` lolos: label ≤ 40, `HH:mm`, hari tidak kosong, `profile_id` milik user; user B tidak bisa membaca pengingat user A.
- [x] **T6.3** Halaman Pengingat · Size M
  - Files: `app/(app)/pengingat/page.tsx`, `components/reminders/reminder-list.tsx`, `components/reminders/reminder-form.tsx`, `components/shell/bottom-nav.tsx`, `e2e/pengingat.spec.ts`
  - Refs: PRD §6 Pengingat, Empty state pengingat; §7 ReminderList, ReminderForm; §13 US8
  - Skills: `modern-web-guidance:modern-web-guidance` (`dialog`, `forms`), `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: daftar (label, jam, hari, Switch aktif tersimpan langsung, rollback + pesan saat gagal); "Tambah pengingat" membuka `<dialog>` (label, `type="time"`, checkbox hari dalam `fieldset`, profil opsional); empty state teks PRD + "Tambah pengingat pagi dan malam" membuat 06.00 "Pagi 1 jam setelah bangun" dan 21.00 "Malam sebelum tidur" yang bisa diubah; item Pengingat muncul di BottomNav; `e2e/pengingat.spec.ts` lolos; Delivery Gate PASS.
- [x] **T6.4** Manifest, ikon placeholder, halaman offline · Size S
  - Files: `app/manifest.ts`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png`, `public/icons/README.md`, `app/offline/page.tsx`
  - Refs: PRD §13 US9 manifest; §6 Logo; antislop R-23
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop-ui`
  - Verify: manifest berisi `name`, `short_name`, `description`, `start_url: "/"`, `display: "standalone"`, `lang: "id"`, `theme_color`/`background_color` dari DESIGN.md, ikon 192, 512, dan 512 `purpose: "maskable"`; `public/icons/README.md` menyatakan ikon adalah placeholder sampai logo disetujui; `/offline` statis tanpa data user.
- [x] **T6.5** Service worker manual dan registrasi · Size M
  - Files: `public/sw.js`, `components/shell/sw-register.tsx`, `app/(app)/layout.tsx`, `e2e/pwa.spec.ts`
  - Refs: PRD §9 Service worker, §13 US9 offline, US8 tap notifikasi; rencana D12
  - Skills: `modern-web-guidance:modern-web-guidance` (`performance` service workers), `owasp-security`
  - Verify: `install` precache `/offline` dan ikon; `activate` menghapus cache versi lama; navigasi network-first dengan fallback `/offline`; GET `/_next/static/*` cache-first; permintaan lain tidak di-cache; `push` menampilkan notifikasi dari payload; `notificationclick` memfokuskan tab app yang ada atau membuka `url` (hanya same-origin); registrasi `register('/sw.js', { scope: '/', updateViaCache: 'none' })`; `e2e/pwa.spec.ts` dengan `context.setOffline(true)` membuka halaman `/offline`; Cache Storage tidak berisi respons halaman ber-sesi.
- [x] **T6.6** Subscribe push: route dan PushPermissionBanner · Size M
  - Files: `app/api/push/subscribe/route.ts`, `lib/data/push-subscriptions.ts`, `components/reminders/push-permission-banner.tsx`, `tests/db/push.test.ts`, `e2e/pengingat.spec.ts`
  - Refs: PRD §9 `/api/push/subscribe`, §13 US8 "meminta izin hanya setelah user menekan tombol", "Izin ditolak: tampilkan panduan"
  - Skills: `owasp-security`, `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: POST tanpa sesi 401; body divalidasi zod; upsert by `endpoint` dengan `owner_id` dari sesi; endpoint milik akun lain di device yang sama dipindahkan ke user sekarang (hapus baris lama dengan admin client, hanya untuk endpoint itu); DELETE menghapus milik sendiri; banner menampilkan status (belum diatur, aktif, ditolak, tidak didukung); `Notification.requestPermission()` hanya dipanggil dari klik "Aktifkan notifikasi" (`e2e/pengingat.spec.ts` memastikan tidak ada prompt saat halaman dibuka); status ditolak menampilkan panduan Android Chrome dan iOS; `npm run test:db -- tests/db/push.test.ts` lolos.
- [x] **T6.7** InstallGuide · Size S
  - Files: `components/reminders/install-guide.tsx`
  - Refs: PRD §7 InstallGuide, §13 US9 "iOS Safari non-standalone menampilkan InstallGuide di halaman Pengingat"
  - Skills: `modern-web-guidance:modern-web-guidance` (`install-web-app`), `antislop`, `antislop-ui`, `antislop-copywriting`
  - Verify: tampil di iOS Safari saat bukan `display-mode: standalone` (deteksi `navigator.standalone` dan media query), berisi langkah Bagikan lalu "Tambahkan ke Layar Utama"; panduan Android berisi menu "Instal aplikasi"; tersembunyi saat standalone (`e2e/pwa.spec.ts` WebKit).
- [x] **T6.8** `lib/push.ts`: payload dan pengirim · Size S
  - Files: `lib/push.ts`, `lib/push.test.ts`
  - Refs: PRD §9 langkah 3 payload, langkah 5 404/410
  - Skills: `superpowers:test-driven-development`, `owasp-security`
  - Verify: `import 'server-only'`; payload `{ title: "Waktunya cek tensi", body: "<label> · <nama panggilan>", url: "/catat?p=<profileId>" }`, tanpa profil `body: "<label>"`, `url: "/catat"`; `sendNotification` dengan `vapidDetails` per panggilan, `TTL: 600`, `urgency: 'high'`; `WebPushError` 404/410 dikembalikan sebagai `'gone'`; `npm test -- lib/push.test.ts` lolos.
- [x] **T6.9** Route cron dengan klaim · Size M
  - Files: `app/api/cron/reminders/route.ts`, `lib/data/reminder-cron.ts`, `tests/db/cron.test.ts`
  - Refs: PRD §9 `/api/cron/reminders`, §13 US8 "tidak terkirim lebih dari sekali", "401", "404/410 dihapus"; rencana D10
  - Skills: `owasp-security`, `postgres-pro`
  - Verify: `npm run test:db -- tests/db/cron.test.ts` lolos dengan pengirim palsu: tanpa atau salah Bearer 401 (dibandingkan `timingSafeEqual`, env kosong juga 401); pengingat jatuh tempo dikirim ke semua subscription owner; 2 panggilan paralel hanya mengirim 1 kali; subscription `'gone'` terhapus; respons `{ sent, removed }`; route `export const maxDuration = 10`.
- [~] **T6.10** Migrasi `0002_cron.sql` dan Vault · Size M
  - Files: `supabase/migrations/20261129144408_0005_cron.sql` (nama 0002 sudah dipakai, lihat log 2026-11-29 21:50), `supabase/seed.sql`, `README.md`
  - Refs: PRD §9 pg_cron + pg_net, §12 `0002_cron.sql`; rencana D11
  - Skills: `postgres-pro`, `owasp-security`
  - Verify: migrasi `create extension if not exists pg_cron`, `create extension if not exists pg_net with schema extensions`, `cron.schedule('tensikami-reminders', '* * * * *', ...)` dengan URL dan Bearer dari `vault.decrypted_secrets` (`reminders_url`, `cron_secret`) dan `timeout_milliseconds := 10000`; seed lokal membuat secret dev; README menulis langkah membuat secret Vault per environment; lokal: `select status_code from net._http_response order by created desc limit 5` menampilkan 200 saat `npm run dev` jalan; produksi: owner membuat secret, hasil 200 dicatat.
- [x] **T6.11** Keluar menghapus push subscription device · Size S
  - Files: `components/shell/sign-out-button.tsx`, `app/(app)/akun/page.tsx`
  - Refs: rencana D22
  - Skills: `owasp-security`, `react-expert`
  - Verify: klik "Keluar": ambil subscription dari `pushManager.getSubscription()`, DELETE `/api/push/subscribe`, `subscription.unsubscribe()`, lalu submit form `POST /keluar` (T1.7); jika langkah push gagal, tetap keluar dan catat event; tanpa JS, form tetap keluar; `e2e/akun.spec.ts` memastikan baris `push_subscriptions` device itu terhapus.
- [ ] **T6.12** Cek installability dan offline di perangkat · Size S
  - Files: `docs/evidence/pwa-install.md`
  - Refs: PRD §13 US9; rencana D23
  - Skills: `superpowers:verification-before-completion`
  - Verify: Chrome DevTools > Application > Manifest di preview tanpa error installability (screenshot); install di 1 HP Android (Chrome) dan 1 iPhone iOS 16.4+ (Add to Home Screen); mode pesawat lalu buka app menampilkan app shell atau `/offline`, bukan halaman error browser; hasil di log.
- [ ] **T6.13** Uji push di perangkat nyata selama 3 hari · Size M
  - Files: `docs/evidence/push-reliability.md`
  - Refs: PRD §2 "≥ 95% notifikasi pengingat tiba ≤ 2 menit", §13 US8 "uji di Android Chrome dan iOS PWA terpasang", §15 langkah 5
  - Skills: `superpowers:verification-before-completion`
  - Verify: 2 pengingat/hari × 3 hari × 2 HP (12 sampel) di deploy produksi; tabel jam dijadwalkan vs jam tiba (screenshot notifikasi); ≥ 95% (≥ 12 dari 12 untuk sampel ini, atau tambah hari jika 1 terlambat) tiba ≤ 2 menit; tap notifikasi membuka Catat dengan profil yang benar; tidak ada notifikasi ganda; hasil di log.

**Exit gate** (all must pass and be logged):
- [ ] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0
- [ ] Semua AC US8 dan US9 dicentang dengan bukti
- [ ] `owasp-security` review + `sentry-security-review` atas route cron, route push, service worker; `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion; cek `modern-web-guidance` (`dialog`, `forms`, `performance`)
- [ ] Produksi: cron 200 di `net._http_response`, push tiba di 2 HP

### Phase 7: Analisis AI

**Goal:** Pengguna yang setuju bisa meminta penjelasan sederhana atas riwayat tensinya, selalu berlabel AI dan bukan diagnosis.
**Covers:** US6; D15, D16.
**Entry:** Exit gate fase 6 lolos. Owner menjawab R3 (profil di bawah 18 tahun).

- [x] **T7.1** Migrasi `0003_ai_consent.sql` · Size S
  - Files: `supabase/migrations/<timestamp>_0003_ai_consent.sql`, `lib/database.types.ts`
  - Refs: PRD §14 Risk Gemini mitigasi "persetujuan sekali", "opsi mematikan fitur AI per akun"; rencana D16
  - Skills: `postgres-pro`
  - Verify: kolom `app_users.ai_consent_at timestamptz null`; `grant update (ai_consent_at)` ke `authenticated`; `npm run db:reset` dan `npm run db:types` sukses; `tests/db/rls.test.ts` diperluas: user hanya mengubah `ai_consent_at` miliknya.
- [x] **T7.2** Builder input Gemini · Size S
  - Files: `lib/gemini-input.ts`, `lib/gemini-input.test.ts`
  - Refs: PRD §9 Gemini input, §13 US6 payload berisi dan tidak berisi
  - Skills: `superpowers:test-driven-development`, `owasp-security`
  - Verify: `npm test -- lib/gemini-input.test.ts` lolos (5.1 Data ke pihak ketiga).
- [x] **T7.3** `lib/gemini.ts`: client, skema, system instruction · Size M
  - Files: `lib/gemini.ts`, `lib/gemini.test.ts`, `lib/schemas.ts`
  - Refs: PRD §8 AiInsightContent, §9 Gemini (system instruction), §13 US6 "Respons Gemini yang tidak sesuai schema"; rencana D15
  - Skills: `owasp-security`, `superpowers:test-driven-development`
  - Verify: `import 'server-only'`; `AiInsightContentSchema` zod; `generateContent({ model: process.env.GEMINI_MODEL, contents, config: { systemInstruction, responseMimeType: 'application/json', responseJsonSchema: z.toJSONSchema(AiInsightContentSchema), abortSignal: AbortSignal.timeout(20000) } })`; hasil divalidasi `safeParse`; system instruction memuat semua aturan PRD §9 (Bahasa Indonesia sederhana, tanpa diagnosis, tanpa nama obat/golongan/dosis, batas 135/85, saran hanya Bab 11.1, pola yang boleh, target umum, aturan kapan ke dokter); `GEMINI_FAKE=1` mengembalikan output tetap dan dilempar error saat `VERCEL_ENV=production` (bukan `NODE_ENV`: e2e memakai `next start`, lihat log T7.3); `npm test -- lib/gemini.test.ts` lolos.
- [x] **T7.4** Route `/api/ai/insight` · Size M
  - Files: `app/api/ai/insight/route.ts`, `lib/data/ai-insights.ts`, `tests/db/ai-insight.test.ts`
  - Refs: PRD §9 `/api/ai/insight`, Rate limit AI; §13 US6
  - Skills: `owasp-security`, `react-expert`
  - Verify: `npm run test:db -- tests/db/ai-insight.test.ts` lolos dengan Gemini palsu: tanpa sesi 401; body zod `{ profileId, from, to }`; profil akun lain 404; `ai_consent_at` null 403; < 5 pengukuran 422 dengan jumlah; permintaan ke-6 untuk profil yang sama di hari lokal yang sama 429 "Batas analisis hari ini tercapai."; output tidak valid 502 dan tidak ada baris tersimpan; sukses menyimpan `model`, `content`, `reading_count`, rentang; `export const maxDuration = 30`.
- [x] **T7.5** AiInsightCard dan langkah persetujuan · Size M
  - Files: `components/dashboard/ai-insight-card.tsx`, `app/(app)/page.tsx`, `e2e/ai.spec.ts`
  - Refs: PRD §6 Kartu Analisis AI, Empty dan error state AI; §13 US6 tombol, bagian, label, waktu
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: label persis "Dibuat oleh AI (Gemini). Bukan diagnosis medis. Konsultasikan dengan dokter." selalu di atas hasil tanpa kontrol sembunyi; bagian Ringkasan, Pola, Saran, Kapan ke dokter, Keterbatasan data dirender sebagai teks biasa; meta "Dibuat <tanggal>, <jam> dari <n> pengukuran"; tombol "Buat analisis AI" nonaktif saat < 5 dengan "Analisis butuh minimal 5 pengukuran. Saat ini: <n>."; "Membuat analisis…"; error menampilkan pesan PRD dan analisis terakhir tetap ada; belum setuju: teks persetujuan (field yang dikirim, Google free tier dapat memakai konten untuk meningkatkan produk) + "Setuju dan buat analisis"; membuka ulang Beranda menampilkan analisis tersimpan tanpa memanggil Gemini (`e2e/ai.spec.ts` menghitung panggilan palsu = 0); Delivery Gate PASS.
- [x] **T7.6** Toggle AI di Akun · Size S
  - Files: `app/(app)/akun/page.tsx`, `lib/actions/account.ts`
  - Refs: PRD §14 Risk Gemini "opsi mematikan fitur AI per akun"
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: Switch "Analisis AI" mencerminkan `ai_consent_at`; mematikan mengosongkan `ai_consent_at` dan kartu kembali ke langkah persetujuan; `e2e/ai.spec.ts` lolos.
- [~] **T7.7** Pilih `GEMINI_MODEL` dan cek key tidak di bundle · Size S
  - Files: `README.md`, `.claude/docs/devplan/devlog-tensikami.md`
  - Refs: PRD §9 "Pilih model Flash yang tersedia di free tier saat build (cek AI Studio). Jangan hardcode."; §13 US6 key
  - Skills: `owasp-security`
  - Verify: owner membuka AI Studio rate-limit page dan memilih model Flash stabil yang tersedia di free tier (per 2026-11-27 kandidat: `gemini-3.6-flash`, `gemini-3.8-flash`, `gemini-3.5-flash-lite`; jangan `gemini-2.5-flash`, shutdown 2026-12-01; jangan alias `gemini-flash-latest`); ID dan limit dicatat di log; `npm run build && npm run check:bundle` exit 0; di produksi DevTools Sources search `AIza` tanpa hasil.

**Exit gate** (all must pass and be logged):
- [ ] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0
- [ ] Semua AC US6 dicentang dengan bukti
- [ ] `owasp-security` review dengan bagian LLM Top 10 2026 (LLM01 Prompt Injection, LLM02 Sensitive Information Disclosure, LLM06 Unbounded Consumption, LLM07 Misinformation, LLM10 Improper Output Handling) + `sentry-security-review`; `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion
- [ ] Produksi: 1 analisis nyata dengan profil uji (data uji, bukan data keluarga) berhasil dan tersimpan

### Phase 8: Ganti password dan admin

**Goal:** Admin membuat, mereset, dan menonaktifkan akun; pengguna mengganti password sementara sendiri.
**Covers:** US10, US11; D21.
**Entry:** Exit gate fase 7 lolos.

- [x] **T8.1** Kebijakan password dan blocklist · Size S
  - Files: `lib/password.ts`, `lib/password.test.ts`, `data/common-passwords.txt`
  - Refs: PRD §13 US10 "minimal 8 karakter, berbeda dari password lama"; rencana D21
  - Skills: `superpowers:test-driven-development`, `owasp-security`
  - Verify: 3000 baris teratas dari SecLists (path dan commit dicatat, baris pertama file berisi sumber dan lisensi MIT sebagai komentar yang dilewati parser); pengecekan case-insensitive; `npm test -- lib/password.test.ts` lolos.
- [x] **T8.2** Aksi `changePassword` · Size M
  - Files: `lib/actions/auth.ts`, `lib/data/auth.ts`, `tests/db/password.test.ts`
  - Refs: PRD §9 `changePassword`, §13 US10
  - Skills: `owasp-security`, `react-expert`
  - Verify: password lama diverifikasi dengan client terpisah tanpa persist sesi (`signInWithPassword`); baru ≥ 8, ≠ lama, sama dengan konfirmasi, bukan password umum; `updateUser({ password })`; `must_change_password=false` lewat admin client; setting Supabase "Secure password change" mati (dicatat); `npm run test:db -- tests/db/password.test.ts` lolos.
- [x] **T8.3** Halaman ganti password dan pengalihan wajib · Size M
  - Files: `app/(auth)/ganti-password/page.tsx`, `components/auth/change-password-form.tsx`, `app/(app)/layout.tsx`, `app/(app)/akun/page.tsx`, `e2e/ganti-password.spec.ts`
  - Refs: PRD §6 Ganti password wajib, §13 US10
  - Skills: `modern-web-guidance:modern-web-guidance` (`forms`), `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: `(app)/layout.tsx` membaca `must_change_password` dan mengalihkan ke `/ganti-password` sebelum halaman lain; form (password lama `current-password`, baru dan konfirmasi `new-password`, hint "Minimal 8 karakter"); sukses mengarahkan ke Beranda; Akun punya form ganti password biasa; `e2e/ganti-password.spec.ts` lolos; Delivery Gate PASS.
- [x] **T8.4** Guard admin · Size S
  - Files: `lib/auth-guards.ts`, `tests/db/admin.test.ts`
  - Refs: PRD §13 US11 "/admin hanya bisa dibuka role admin. User biasa mendapat 404."
  - Skills: `owasp-security`
  - Verify: `requireAdmin()` membaca role lewat sesi user dan memanggil `notFound()` untuk non-admin; dipanggil di halaman dan di setiap aksi admin; test user biasa memanggil aksi admin langsung ditolak.
- [x] **T8.5** Aksi `adminCreateUser` · Size M
  - Files: `lib/actions/admin.ts`, `lib/data/admin.ts`, `tests/db/admin.test.ts`
  - Refs: PRD §9 `adminCreateUser`, §13 US11 buat akun, §8 Trigger
  - Skills: `owasp-security`, `postgres-pro`
  - Verify: username `^[a-z0-9_]{3,20}$`, nama tampilan, password sementara ≥ 8 dan bukan password umum; `auth.admin.createUser({ email: <sintetis>, password, email_confirm: true })` lalu insert `app_users` (`role 'user'`, `must_change_password true`); jika insert gagal, user Auth dihapus; username duplikat membalas "Username sudah dipakai."; profil default terbentuk; `npm run test:db -- tests/db/admin.test.ts` lolos.
- [x] **T8.6** Aksi reset password dan nonaktifkan · Size M
  - Files: `lib/actions/admin.ts`, `lib/data/admin.ts`, `tests/db/admin.test.ts`
  - Refs: PRD §9 `adminResetPassword`, `adminSetActive`; §13 US11 reset, nonaktifkan, diri sendiri
  - Skills: `owasp-security`
  - Verify: reset mengatur password sementara baru (cek blocklist) dan `must_change_password=true`; nonaktifkan mengatur `is_active=false` dan `ban_duration: '876000h'` (aktifkan: `'none'`); login berikutnya ditolak dengan pesan PRD; admin menonaktifkan dirinya sendiri ditolak; test lolos.
- [x] **T8.7** Halaman Admin · Size M
  - Files: `app/(app)/admin/page.tsx`, `components/admin/admin-user-table.tsx`, `components/admin/admin-create-user-form.tsx`, `components/admin/admin-reset-password-dialog.tsx`, `e2e/admin.spec.ts`
  - Refs: PRD §6 Admin, §7 Admin components, §13 US11
  - Skills: `modern-web-guidance:modern-web-guidance` (`dialog`, `responsive-table`, `forms`), `antislop`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `react-expert`
  - Verify: tabel (username, nama tampilan, status, aksi) responsif di 360px; "Buat akun", "Reset password", "Nonaktifkan"/"Aktifkan" dengan `<dialog>`; tautan Admin di Akun hanya untuk admin; user biasa membuka `/admin` mendapat 404; halaman admin tidak menampilkan profil atau pengukuran siapa pun; `e2e/admin.spec.ts` lolos; Delivery Gate PASS.

**Exit gate** (all must pass and be logged):
- [ ] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0
- [ ] Semua AC US10 dan US11 dicentang dengan bukti
- [ ] `owasp-security` review + `sentry-security-review` atas aksi admin dan ganti password; `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion
- [ ] Preview deploy: admin membuat akun, user login dengan password sementara, dipaksa ganti, admin menonaktifkan, login berikutnya ditolak

### Phase 8B: Panduan

**Goal:** Pengguna membaca panduan singkat cara memakai TensiKami dan ringkasan rujukan klinis (PNPK 2026, dilengkapi PERHI 2021) beserta sumbernya, tanpa meninggalkan aplikasi.
**Covers:** US12; D30; PRD §6 Panduan.
**Entry:** Exit gate fase 8 lolos, supaya bagian "Cara pakai" menjelaskan fitur yang benar-benar ada. Bagian Konsensus (T8B.1 topik B, T8B.2, T8B.3) tidak bergantung fase lain; owner boleh memajukan fase ini setelah fase 4 selesai dan menyelesaikan topik "Cara pakai" yang fiturnya belum ada di fase 8B. Nama "8B" dipilih supaya nomor T9.x dan entri log lama tidak berubah.
**Batches:** none

- [x] **T8B.1** Isi Panduan dan checklist ukur satu sumber · Size M
  - Files: `lib/panduan-content.ts`, `lib/panduan-content.test.ts`, `components/readings/measurement-guide.tsx`, `lib/bp.ts` (ekspor teks status HBPM jika belum diekspor di T4.4)
  - Refs: PRD §6 Panduan (A dan B), §8 Panduan, §13 US12 (satu sumber checklist, tabel kategori, sumber tiap topik, kata terlarang); [referensi-pnpk-hipertensi-2026.md](../referensi-pnpk-hipertensi-2026.md) A1 sampai A6, A8, A10; [referensi-konsensus-perhi-2021.md](../referensi-konsensus-perhi-2021.md) A6 (alkohol); [referensi-inash-2024-hipertensi-resisten.md](../referensi-inash-2024-hipertensi-resisten.md) A2 (tabel manset)
  - Skills: `superpowers:test-driven-development`, `antislop-copywriting`
  - Verify: `lib/panduan-content.ts` mengekspor topik bagian A dan B (`id`, judul, isi, sumber `{ dokumen, bab, halaman }` untuk bagian B) dan `MEASUREMENT_STEPS` (teks sama persis dengan `STEPS` di `MeasurementGuide`, yang sekarang mengimpornya); kalimat status HBPM di topik `tensi-rumah` diimpor dari konstanta yang dipakai `HomeBpCard`; isi bagian B hanya dari bagian A referensi, tidak dari bagian B referensi (obat, risiko, ABPM); `npm test -- lib/panduan-content.test.ts` lolos dengan kasus di 5.6; `npm test -- lib/bp.test.ts` tetap lolos; `npx playwright test e2e/catat.spec.ts` lolos (panel Panduan ukur tidak berubah).
- [x] **T8B.2** GuideSection dan GuideLink · Size S
  - Files: `components/panduan/guide-section.tsx`, `components/panduan/guide-link.tsx`
  - Refs: PRD §7 GuideSection, GuideLink; §10 "Bagian Panduan yang dibuka"; §13 US12 topik bisa dilipat, anchor membuka topik, tanpa JavaScript tetap terbaca
  - Skills: `modern-web-guidance:modern-web-guidance` (guide untuk `<details>` dan navigasi anchor), `antislop`, `antislop-ui`, `antislop-human`, `react-expert`
  - Verify: `GuideSection` = `<details id>` native dengan `<summary>` min-h 48px, fokus terlihat, baris sumber di bawah isi; client code sekecil mungkin (hanya membuka `<details>` yang cocok dengan `location.hash` saat mount dan `hashchange`); `GuideLink` = `<Link href="/panduan#<id>">` berlabel "Pelajari" dengan `aria-label` yang menyebut topik; typecheck dan lint exit 0.
- [x] **T8B.3** Halaman Panduan · Size M
  - Files: `app/(app)/panduan/page.tsx`, `e2e/panduan.spec.ts`, `e2e/a11y.spec.ts`
  - Refs: PRD §6 Panduan, §13 US12 (login, dua bagian, daftar isi, tabel kategori, penutup, 360px, tanpa JS)
  - Skills: `modern-web-guidance:modern-web-guidance` (`accessibility`, tabel responsif), `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `antislop-copywriting`, `react-expert`
  - Verify: Server Component tanpa fetch data; metadata title "Panduan · TensiKami"; dua bagian "Cara pakai TensiKami" dan "Rujukan klinis" dengan daftar isi bertautan; tabel kategori dirender dari `BP_CATEGORY_LABELS`, terbaca di 360px tanpa scroll horizontal; penutup persis "TensiKami adalah alat bantu mencatat, bukan alat diagnosis. Keputusan pengobatan ada di dokter."; `e2e/panduan.spec.ts`: tanpa sesi ke `/login?next=/panduan`; hash `#kategori` membuka topik; tanpa JavaScript (`javaScriptEnabled: false`) semua isi topik ada di DOM dan terbaca; 360px tanpa scroll horizontal; `/panduan` masuk daftar halaman di `e2e/a11y.spec.ts` dengan 0 pelanggaran serious/critical di kedua tema; Delivery Gate PASS.
- [x] **T8B.4** Pintu masuk dan tautan "Pelajari" · Size S
  - Files: `app/(app)/akun/page.tsx`, `components/readings/bp-category-chip.tsx`, `components/dashboard/home-bp-card.tsx`, `components/readings/measurement-guide.tsx`, `e2e/akun.spec.ts`, `e2e/panduan.spec.ts`
  - Refs: PRD §6 Navigasi (Panduan tanpa item bottom nav), Akun, tautan "Pelajari"; §13 US12 tautan di Akun dan tiga "Pelajari"
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop-ui`, `antislop-human`, `antislop-copywriting`
  - Verify: Akun punya tautan "Panduan" (gaya `btn btn-secondary`, sama dengan "Kelola profil"); `BottomNav` tidak berubah; popover chip menautkan ke `#kategori`, `HomeBpCard` ke `#tensi-rumah`, panel Panduan ukur ke `#cara-ukur`; e2e: klik Akun lalu Panduan membuka `/panduan`, klik "Pelajari" dari popover chip membuka topik Kategori; `npm run verify` exit 0; Delivery Gate PASS.

**Exit gate** (all must pass and be logged):
- [ ] `npm run verify` dan `npm run test:e2e` exit 0 (tanpa perubahan DB, `npm run test:db` tidak wajib)
- [ ] Semua AC US12 dicentang dengan bukti, kecuali tinjauan dokter (dibawa ke T9.7) dan item "Bottom nav punya item Panduan" (dipenuhi di Fase 8C)
- [ ] `ponytail:ponytail-review`; antislop Delivery Gate + checklist companion (termasuk Copywriting atas seluruh teks Panduan); cek `modern-web-guidance` (`accessibility`); owner membaca seluruh teks Panduan dan membandingkan 3 klaim angka (kategori, 135/85, 3 hari) dengan PDF PNPK 2026
- [ ] Deploy: buka `/panduan` di HP 360px dari tab Panduan (setelah Fase 8C) atau dari tautan sementara di Pengaturan, klik tiga tautan "Pelajari", semua membuka topik yang benar

### Phase 8C: Pengaturan dan Panduan di navigasi

**Goal:** Tab Akun menjadi Pengaturan, Pengingat pindah ke dalam menu Pengaturan, dan tab Pengingat menjadi Panduan.
**Covers:** US8, US9, US12; D33; PRD §6 Navigasi, Pengaturan, Pengingat, Panduan; §13 CR 2026-12-05.
**Entry:** Owner menyetujui CR 2026-12-05 dan route baru (D33). Fase 8B sudah punya `/panduan`, `/akun`, dan `/pengingat`.

- [x] **T8C.1** Route Pengaturan dan redirect route lama · Size M
  - Files: `app/(app)/pengaturan/page.tsx` (pindah dari `app/(app)/akun/page.tsx`), `app/(app)/pengaturan/pengingat/page.tsx` dan `loading.tsx` (pindah dari `app/(app)/pengingat/`), `next.config.ts` (`redirects`)
  - Refs: PRD §6 Pengaturan, Pengingat; §13 CR 2026-12-05
  - Skills: `modern-web-guidance:modern-web-guidance`, `antislop-ui`, `antislop-human`, `react-expert`
  - Verify: `/akun` membalas 308 ke `/pengaturan` dan `/pengingat` ke `/pengaturan/pengingat`, query string dipertahankan; tanpa sesi, `/pengaturan` diarahkan ke `/login?next=%2Fpengaturan` lalu kembali ke sana setelah login; seluruh isi halaman Pengingat (daftar, dialog tambah, izin notifikasi, InstallGuide) tetap bekerja di route baru; tidak ada impor atau tautan internal ke file lama; `npm run verify` exit 0.
- [x] **T8C.2** Menu Pengaturan · Size M
  - Files: `app/(app)/pengaturan/page.tsx`, `components/settings/settings-menu.tsx` (baru), `e2e/pengaturan.spec.ts` (ganti nama dari `e2e/akun.spec.ts`)
  - Refs: PRD §6 Pengaturan, §7 SettingsMenu, §13 CR 2026-12-05
  - Skills: `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `antislop-copywriting`, `react-expert`
  - Verify: halaman berisi baris menu Pengingat (ke `/pengaturan/pengingat`), Profil (ke `/profil`), Admin (hanya admin, ke `/admin`), plus ganti password, tema, dan keluar; tidak ada tautan "Panduan" di halaman ini; semua baris dan kontrol ≥ 48px, 320px dan 360px tanpa scroll horizontal; axe 0 serious/critical di kedua tema; click-through e2e: Pengingat membuka daftar pengingat, Profil membuka `/profil`, Admin hanya terlihat untuk admin; Delivery Gate PASS.
- [x] **T8C.3** Bottom nav dan side rail · Size S
  - Files: `components/shell/bottom-nav.tsx`, `components/shell/app-shell.tsx`, `e2e/a11y.spec.ts`
  - Refs: PRD §6 Navigasi mobile, §13 CR 2026-12-05; DESIGN.md §10
  - Skills: `antislop-ui`, `antislop-human`, `antislop-layoutmobile`
  - Verify: nav berisi tepat 5 item: Beranda, Riwayat, Catat, Panduan, Pengaturan; ikon `House`, `ClockCounterClockwise`, `Plus`, `BookOpen`, `Gear`; `aria-current="page"` benar untuk `/panduan` dan untuk `/pengaturan` termasuk saat membuka `/pengaturan/pengingat`; tidak ada item Pengingat atau Akun; 320px dan 360px tanpa overflow; axe 0 serious/critical di kedua tema; Delivery Gate PASS.
- [x] **T8C.4** Sinkronisasi test dan teks lama · Size S
  - Files: `e2e/{pengingat,pwa,ganti-password,admin,panduan}.spec.ts`, `e2e/akun.spec.ts` (dihapus setelah diganti nama), `README.md` bila menyebut route
  - Refs: PRD §13 US8, US9, US10, US11, US12, CR 2026-12-05
  - Skills: `superpowers:verification-before-completion`
  - Verify: `npm run test:e2e` exit 0; grep `/akun` dan `/pengingat` di `app`, `components`, `e2e`, `lib` hanya menemukan aturan redirect dan komentar riwayat; teks "Akun" yang berarti pengaturan akun tidak tersisa di navigasi atau judul halaman; login setelah notifikasi pengingat tetap membuka `/pengaturan/pengingat` atau `/catat` sesuai tujuan notifikasi.

**Exit gate** (all must pass and be logged):
- [x] `npm run verify` dan `npm run test:e2e` exit 0
- [x] Semua 4 AC CR 2026-12-05 dicentang dengan bukti
- [ ] Owner click-through di HP: tab Panduan, tab Pengaturan, menu Pengingat, redirect `/akun` dan `/pengingat`, tema, keluar

### Phase 9: Hardening & Release

**Goal:** TensiKami dirilis ke keluarga dengan keamanan, aksesibilitas, performa, dan pemulihan data yang terverifikasi.
**Covers:** semua US; 5.1 sampai 5.8.
**Entry:** Exit gate fase 8C lolos.

- [ ] **T9.1** Review keamanan seluruh repo · Size M
  - Files: `docs/evidence/security-review.md`
  - Refs: rencana 5.1; PRD §3 UU PDP
  - Skills: `owasp-security`, `sentry-security-review`
  - Verify: workflow 5 langkah `owasp-security` atas semua entry point (Server Actions, route handler, proxy, service worker, migrasi); `sentry-security-review`; grep `console.` memastikan aturan 5.8; setiap temuan diperbaiki dengan test atau dicatat dengan alasan; `npm audit --audit-level=high` 0.
- [ ] **T9.2** Trusted Types dan HSTS · Size S
  - Files: `proxy.ts`, `next.config.ts`
  - Refs: modern-web-guidance `security` §3.3, HSTS
  - Skills: `owasp-security`, `modern-web-guidance:modern-web-guidance`
  - Verify: tambahkan `Content-Security-Policy-Report-Only: require-trusted-types-for 'script'` di preview, click-through semua halaman; 0 pelanggaran di console: pindahkan ke CSP enforced; ada pelanggaran: catat sumbernya dan biarkan report-only; HSTS dinaikkan ke `max-age=31536000; includeSubDomains` setelah 7 hari produksi stabil (domain `*.vercel.app` tidak memakai `preload`).
- [ ] **T9.3** Audit aksesibilitas · Size M
  - Files: `docs/evidence/a11y-audit.md`
  - Refs: PRD §3 WCAG 2.2 AA, §6 Accessibility Notes; rencana 5.4
  - Skills: `antislop-human`, `modern-web-guidance:modern-web-guidance` (`accessibility`)
  - Verify: `e2e/a11y.spec.ts` 0 serious/critical di semua halaman, kedua tema; keyboard saja untuk semua alur; zoom 200% dan 320px tanpa kehilangan konten; TalkBack (Android) dan VoiceOver (iOS) di Login, Catat, Beranda, Riwayat; semua pasangan warna DESIGN.md dicek ulang dengan `contrast-check.py`; temuan diperbaiki.
- [ ] **T9.4** Laporan performa terhadap 5.5 · Size S
  - Files: `docs/evidence/performance.md`
  - Refs: PRD §2 Success Metrics; rencana 5.5
  - Skills: `modern-web-guidance:modern-web-guidance` (`performance`)
  - Verify: Lighthouse 13.6.0 mobile (lab) untuk Beranda dan Catat; waktu catat ulang di PWA terpasang; ringkasan hasil T5.7 dan T6.13; nilai lapangan ditulis "not measured".
- [ ] **T9.5** Latihan backup dan restore · Size M
  - Files: `README.md` (bagian Backup)
  - Refs: PRD §14 Supabase pause; rencana 5.2
  - Skills: `postgres-pro`
  - Verify: `npx supabase db dump --linked -f <path di luar repo>` (schema) dan `--data-only` (data) dari produksi; file disimpan terenkripsi di luar repo dan tidak pernah di-commit; restore ke Supabase lokal (`npx supabase db reset` lalu `psql` restore) dan login + data tampil; langkah ditulis di README.
- [ ] **T9.6** README operasi · Size M
  - Files: `README.md`
  - Refs: PRD §14 Risk "Dokumentasikan cara reset admin pertama via SQL di README"; rencana 6
  - Skills: `antislop-copywriting`
  - Verify: README berisi setup lokal, env vars, bootstrap dan reset admin (Dashboard + SQL), restore project yang ter-pause, kueri cek cron (`cron.job`, `net._http_response`), rotasi `CRON_SECRET` (Vercel + Vault), dampak rotasi VAPID (semua subscription harus subscribe ulang), mengganti `GEMINI_MODEL`, menangani permintaan hapus data (UU PDP: hapus `app_users` dengan cascade + user Auth), backup.
- [ ] **T9.7** Sign-off owner dan klinis · Size S
  - Files: `.claude/docs/devplan/devplan-tensikami.md` (log, bagian 9)
  - Refs: PRD §14 Open Questions, §15 Sign-off, Next steps 1 dan 6
  - Skills: `superpowers:verification-before-completion`
  - Verify: jawaban owner dicatat untuk R5 (nama final), R6 (logo; jika disetujui, ganti ikon placeholder), R7 (chip kategori dikonfirmasi 1 dokter), R8 (interpretasi hari pertama), R9 (cek ulang pedoman Kemenkes atau PERHI yang lebih baru dari PNPK 2026), R37 (dokter meninjau teks Panduan bagian Rujukan klinis, revisi dicatat dan diterapkan di `lib/panduan-content.ts`), contoh PDF ditunjukkan ke dokter dan revisi format dicatat.
- [ ] **T9.8** Rilis produksi dan smoke test · Size S
  - Files: `README.md` (bagian Release checklist)
  - Refs: PRD §15 MVP scope
  - Skills: `run`, `superpowers:verification-before-completion`
  - Verify: checklist: env Production lengkap; Supabase Auth Site URL = domain produksi; sign-up mati (tes T0.6 ke produksi); Vault `reminders_url` ke domain produksi; `GEMINI_FAKE` tidak ada; smoke test login, catat, riwayat, profil, dasbor, ekspor, pengingat, AI, admin, panduan di HP; hasil di log.
- [ ] **T9.9** Pantau pause Supabase 7 hari · Size S
  - Files: `.claude/docs/devplan/devlog-tensikami.md`
  - Refs: PRD §14 Risk "Pantau di minggu pertama"
  - Skills: `superpowers:verification-before-completion`
  - Verify: hari ke-7 dan ke-8 setelah rilis, dashboard Supabase menunjukkan project aktif dan tidak ada email peringatan pause; jika ter-pause, restore dan catat.

**Exit gate** (all must pass and be logged):
- [ ] `npm run verify`, `npm run test:db`, `npm run test:e2e` exit 0 di commit rilis
- [ ] Semua baris bagian 8 punya bukti; semua AC PRD dicentang
- [ ] Semua review fase 9 selesai, temuan diperbaiki atau dicatat
- [ ] Produksi berjalan 7 hari tanpa pause, push tiba, backup terakhir < 7 hari

---

## 8. Traceability Matrix

| User story | Acceptance criteria | Tasks | Tests |
|---|---|---|---|
| US1 | Username + password benar membuka Beranda dengan profil default | T1.2, T1.3, T1.6, T0.7 | `e2e/login.spec.ts`, `tests/db/triggers.test.ts` |
| US1 | Username dinormalisasi lowercase dan di-trim | T1.1, T1.2 | `lib/auth.test.ts` |
| US1 | Kredensial salah: "Username atau password salah" tanpa menyebut mana | T1.2, T1.3 | `tests/db/auth.test.ts`, `e2e/login.spec.ts` |
| US1 | `is_active=false` ditolak dengan "Akun dinonaktifkan. Hubungi admin." | T1.2 | `tests/db/auth.test.ts` |
| US1 | Tidak ada route pendaftaran; sign-up API ditolak | T0.6, T0.15, T1.3 | T0.6 perintah sign-up, `e2e/login.spec.ts` |
| US1 | Route (app) tanpa sesi ke `/login?next=<path>` lalu kembali | T1.1, T1.4 | `lib/auth.test.ts`, `e2e/login.spec.ts` |
| US2 | Field SYS, DIA, PULSE berurutan dengan label persis | T2.5 | `e2e/catat.spec.ts` |
| US2 | Keyboard angka (`inputmode="numeric"`) | T2.5 | `e2e/catat.spec.ts` (atribut), T2.13 HP |
| US2 | Waktu ukur default sekarang, bisa diubah, ≤ 5 menit ke depan | T2.2, T2.5, T0.7 | `lib/schemas.test.ts`, `tests/db/constraints.test.ts` |
| US2 | Validasi SYS 50 sampai 299, DIA 30 sampai 200, PULSE 30 sampai 200, SYS > DIA, pesan per field | T2.2, T2.5, T0.7 | `lib/schemas.test.ts`, `tests/db/constraints.test.ts` |
| US2 | Opsi lanjutan tertutup: manset OK, detak tidak teratur, catatan ≤ 500 | T2.6 | `e2e/catat.spec.ts` |
| US2 | Periode otomatis dari jam dan bisa diubah | T2.1, T2.6 | `lib/bp.test.ts`, `e2e/catat.spec.ts` |
| US2 | Opsi lanjutan berisi Lengan dan kotak centang "Saya minum obat tensi" dengan pilihan Sebelum / Sesudah (D32) | T2.6, T4.0b | `e2e/catat.spec.ts` |
| US2 | Chip kategori saat SYS dan DIA valid, dengan info "Acuan klasifikasi klinik" (kategori D31) | T2.1, T2.6, T4.0 | `lib/bp.test.ts`, `e2e/catat.spec.ts` |
| US2 | Panduan ukur terbuka di 3 kunjungan pertama | T2.7 | `e2e/catat.spec.ts` |
| US2 | Toast dengan aksi "Catat pengukuran ke-2" (profil, periode, lengan sama, +1 menit) | T2.8 | `e2e/catat.spec.ts` |
| US2 | Selisih SYS > 10 mmHg di sesi menampilkan saran ukur sekali lagi | T2.8, T4.1 | `lib/bp.test.ts`, `e2e/catat.spec.ts` |
| US2 | Konfirmasi duplikat tidak muncul dari aksi "Catat pengukuran ke-2" | T2.4, T2.8 | `tests/db/readings.test.ts`, `e2e/catat.spec.ts` |
| US2 | Simpan sukses: toast "Tersimpan", ke Beranda, kartu terakhir terbarui | T2.8, T2.9 | `e2e/catat.spec.ts` |
| US2 | Duplikat ±2 menit: "Sepertinya sudah tercatat. Simpan lagi?" | T2.4, T2.8 | `tests/db/readings.test.ts`, `e2e/catat.spec.ts` |
| US2 | ≥ 180 atau ≥ 110: peringatan IGD setelah simpan | T2.1, T2.8 | `lib/bp.test.ts`, `e2e/catat.spec.ts` |
| US2 | Gagal jaringan: isian tetap, "Gagal menyimpan. Coba lagi." | T2.8 | `e2e/catat.spec.ts` |
| US3 | Dikelompokkan per tanggal lokal, terbaru dulu, 30 hari default | T2.10 | `e2e/riwayat.spec.ts` |
| US3 | Baris: jam, SYS/DIA, PULSE, chip, ikon detak tidak teratur | T2.10 | `e2e/riwayat.spec.ts` |
| US3 | Ubah membuka form terisi, simpan memperbarui `updated_at` | T2.4, T2.11 | `tests/db/readings.test.ts`, `e2e/riwayat.spec.ts` |
| US3 | Hapus dengan konfirmasi, baris hilang tanpa reload penuh | T2.11 | `e2e/riwayat.spec.ts` |
| US3 | Tidak bisa membaca atau mengubah reading akun lain (2 akun) | T0.9, T2.4, T2.11 | `tests/db/rls.test.ts`, `tests/db/readings.test.ts` |
| US4 | Akun baru punya 1 profil dengan nama = nama tampilan | T0.7, T8.5 | `tests/db/triggers.test.ts`, `tests/db/admin.test.ts` |
| US4 | Form profil berisi 6 field | T3.3 | `e2e/profil.spec.ts` |
| US4 | Nama panggilan dari kata pertama nama lengkap, tetap bisa diubah | T3.1, T3.3 | `lib/profile.test.ts`, `e2e/profil.spec.ts` |
| US4 | Validasi tanggal lahir, tinggi, berat, 1 desimal koma/titik, pesan Indonesia | T3.1, T3.2, T0.7 | `lib/profile.test.ts`, `tests/db/profiles.test.ts` |
| US4 | Tinggi dan berat `inputmode="decimal"` dengan satuan terlihat | T3.3 | `e2e/profil.spec.ts` |
| US4 | Umur dan IMT read-only setelah field terisi | T3.1, T3.3 | `lib/profile.test.ts`, `e2e/profil.spec.ts` |
| US4 | Mengubah berat memperbarui `weight_updated_at`, field lain tidak | T0.7, T3.2 | `tests/db/triggers.test.ts`, `tests/db/profiles.test.ts` |
| US4 | Data diri kosong menampilkan ajakan lengkapi data | T3.4 | `e2e/profil.spec.ts` |
| US4 | ProfileSwitcher menampilkan nama panggilan dan mengganti data di Beranda, Riwayat, Catat, Ekspor | T2.3, T3.5, T5.6 | `e2e/profil.spec.ts`, `e2e/ekspor.spec.ts` |
| US4 | Profil aktif bertahan setelah app ditutup dan dibuka | T2.3, T3.5 | `e2e/profil.spec.ts` |
| US4 | Hapus profil dengan mengetik nama panggilan, pengukuran ikut terhapus | T3.2, T3.4 | `tests/db/profiles.test.ts`, `e2e/profil.spec.ts` |
| US4 | Unit test umur (ulang tahun, 29 Februari) dan IMT 170/65 = 22,5 | T3.1 | `lib/profile.test.ts` |
| US4 | Profil terakhir tidak bisa dihapus (tombol nonaktif + alasan) | T3.2, T3.4 | `tests/db/profiles.test.ts`, `e2e/profil.spec.ts` |
| US5 | Grafik SYS dan DIA untuk 7, 30, 90 hari, PULSE lewat toggle | T4.2, T4.3 | `e2e/beranda.spec.ts` |
| US5 | Garis acuan 135/85 berlabel "Batas tensi rumah" | T4.3 | `e2e/beranda.spec.ts` |
| US5 | Tooltip tanggal, jam, SYS/DIA, PULSE | T4.3 | `e2e/beranda.spec.ts` |
| US5 | Grafik memplot nilai sesi, tooltip menyebut jumlah pengukuran | T4.1, T4.3 | `lib/bp.test.ts`, `e2e/beranda.spec.ts` |
| US5 | Kartu rerata pagi, malam, gabungan tanpa hari pertama | T4.1, T4.4 | `lib/bp.test.ts` |
| US5 | < 3 hari setelah hari pertama dibuang: pesan, bukan angka | T4.1, T4.4 | `lib/bp.test.ts`, `e2e/beranda.spec.ts` |
| US5 | Status rerata tiga tingkat: < 120/70, 120/70 sampai < 135/85, ≥ 135/85 ("Di atas batas tensi rumah (135/85). Bawa data ini ke dokter.") | T4.1, T4.4 | `lib/bp.test.ts`, `e2e/beranda.spec.ts` |
| US5 | Unit test status rerata (119/69, 120/60, 110/70, 134/84, 135/70, 120/85) | T4.1 | `lib/bp.test.ts` |
| US5 | Ringkasan min, maks, jumlah, rerata nadi, rerata tekanan nadi | T4.1, T4.4 | `lib/bp.test.ts` |
| US2 | Form ubah menampilkan centang dan pilihan dari data tersimpan | T4.0b | `e2e/catat.spec.ts` |
| US5 | Unit test batas kategori (8 nilai PRD v1.2) | T2.1, T4.0 | `lib/bp.test.ts` |
| US5 | Unit test sesi 10 vs 11 menit, hari pertama, batas 3 hari | T4.1 | `lib/bp.test.ts` |
| US5 | Empty state dan skeleton sesuai Section 6 | T4.5 | `e2e/beranda.spec.ts` |
| US5 | Grafik terbaca di 360px tanpa scroll horizontal | T4.3 | `e2e/beranda.spec.ts` |
| US6 | Tombol nonaktif jika < 5 pengukuran, dengan jumlah | T7.5 | `e2e/ai.spec.ts` |
| US6 | Bagian Ringkasan, Pola, Saran, Kapan ke dokter, Keterbatasan data | T7.3, T7.5 | `lib/gemini.test.ts`, `e2e/ai.spec.ts` |
| US6 | Label AI selalu tampil di atas hasil, tidak bisa disembunyikan | T7.5 | `e2e/ai.spec.ts` |
| US6 | Waktu pembuatan dan jumlah pengukuran tampil | T7.5 | `e2e/ai.spec.ts` |
| US6 | Payload berisi umur, jenis kelamin, tinggi, berat, IMT | T7.2 | `lib/gemini-input.test.ts` |
| US6 | Payload tanpa nama, nama panggilan, tanggal lahir, username, catatan | T7.2 | `lib/gemini-input.test.ts` |
| US6 | Hasil tersimpan dan tampil tanpa memanggil Gemini lagi | T7.4, T7.5 | `tests/db/ai-insight.test.ts`, `e2e/ai.spec.ts` |
| US6 | > 5 per profil per hari: 429 "Batas analisis hari ini tercapai." | T7.4 | `tests/db/ai-insight.test.ts` |
| US6 | Respons tidak sesuai schema: error state, tidak menyimpan | T7.3, T7.4, T7.5 | `lib/gemini.test.ts`, `tests/db/ai-insight.test.ts` |
| US6 | `GEMINI_API_KEY` tidak di bundle client | T0.4, T7.3, T7.7 | `npm run check:bundle`, DevTools Sources |
| US7 | Pilih profil dan rentang 7, 30, 90, atau dari sampai | T5.6 | `e2e/ekspor.spec.ts` |
| US7 | Jumlah tampil sebelum unduh; 0 data menonaktifkan tombol | T5.6 | `e2e/ekspor.spec.ts` |
| US7 | Blok Data Pasien di halaman 1 | T5.3, T5.4 | `lib/report.test.ts` |
| US7 | Field kosong ditulis "Tidak diisi" | T5.3 | `lib/report.test.ts` |
| US7 | Blok HBPM: rerata, jumlah hari dan sesi, status | T4.1, T5.3, T5.4 | `lib/report.test.ts` |
| US7 | Catatan metode HBPM persis PRD | T5.3 | `lib/report.test.ts` |
| US7 | Rentang, tanggal cetak, ringkasan, grafik, tabel lengkap | T5.2, T5.3, T5.4 | `lib/report.test.ts`, `lib/chart-geometry.test.ts` |
| US7 | Keterangan kolom kategori di bawah tabel | T5.4 | PDF contoh T5.4 |
| US7 | Footer tiap halaman: nomor halaman + teks PRD | T5.4 | PDF contoh T5.4 |
| US7 | Analisis AI tidak masuk PDF | T5.3 | `lib/report.test.ts` |
| US7 | Nama file `tensi-<slug>-<YYYYMMDD>-<YYYYMMDD>.pdf` | T5.3, T5.5 | `lib/report.test.ts`, `e2e/ekspor.spec.ts` |
| US7 | 180 pengukuran ≤ 5 s di Android, tanpa freeze > 1 s | T5.5, T5.7 | `docs/evidence/pdf-performance.md` |
| US7 | Terbaca saat dicetak hitam-putih | T5.4, T5.7 | `docs/evidence/pdf-performance.md` |
| US8 | Halaman Pengingat dibuka dari Pengaturan di `/pengaturan/pengingat`, tanpa item nav sendiri | T8C.1, T8C.2, T8C.3 | `e2e/pengaturan.spec.ts`, `e2e/pengingat.spec.ts` |
| US8 | Lebih dari 1 pengingat dengan label, jam, hari, profil opsional | T6.2, T6.3 | `tests/db/reminders.test.ts`, `e2e/pengingat.spec.ts` |
| US8 | Toggle aktif tersimpan langsung | T6.3 | `e2e/pengingat.spec.ts` |
| US8 | Izin diminta hanya setelah tombol ditekan | T6.6 | `e2e/pengingat.spec.ts` |
| US8 | Notifikasi ≤ 2 menit saat app tertutup (Android, iOS) | T6.5, T6.9, T6.10, T6.13 | `docs/evidence/push-reliability.md` |
| US8 | Tap notifikasi membuka Catat dengan profil sesuai | T6.5, T6.8, T6.13 | `lib/push.test.ts`, `docs/evidence/push-reliability.md` |
| US8 | Satu pengingat tidak terkirim lebih dari sekali per hari lokal | T6.1, T6.9 | `lib/reminders.test.ts`, `tests/db/cron.test.ts` |
| US8 | Cron tanpa `CRON_SECRET` benar membalas 401 | T6.9 | `tests/db/cron.test.ts` |
| US8 | Subscription 404/410 dihapus otomatis | T6.8, T6.9 | `lib/push.test.ts`, `tests/db/cron.test.ts` |
| US8 | Izin ditolak: panduan dari pengaturan browser | T6.6 | `e2e/pengingat.spec.ts` |
| US8 | Unit test jendela 10 menit, pergantian hari, filter hari | T6.1 | `lib/reminders.test.ts` |
| US9 | Manifest valid (nama, short_name, ikon 192/512 + maskable, standalone, start_url, lang) | T6.4 | `e2e/pwa.spec.ts` (fetch manifest), T6.12 |
| US9 | Installability terukur (D23: DevTools Manifest + install nyata, menggantikan Lighthouse PWA) | T6.12 | `docs/evidence/pwa-install.md` |
| US9 | iOS Safari non-standalone menampilkan InstallGuide di Pengingat (`/pengaturan/pengingat`) | T6.7, T8C.1 | `e2e/pwa.spec.ts` (WebKit) |
| US9 | Offline menampilkan app shell atau `/offline` | T6.4, T6.5, T6.12 | `e2e/pwa.spec.ts`, `docs/evidence/pwa-install.md` |
| US10 | `must_change_password=true` diarahkan ke `/ganti-password` | T8.3 | `e2e/ganti-password.spec.ts` |
| US10 | Baru ≥ 8, berbeda dari lama, konfirmasi sama | T8.1, T8.2 | `lib/password.test.ts`, `tests/db/password.test.ts` |
| US10 | Sukses: flag di-reset dan masuk ke Beranda | T8.2, T8.3 | `tests/db/password.test.ts`, `e2e/ganti-password.spec.ts` |
| US11 | `/admin` hanya admin, user biasa 404 | T8.4, T8.7 | `tests/db/admin.test.ts`, `e2e/admin.spec.ts` |
| US11 | Buat akun: username unik dan valid, nama, password ≥ 8; duplikat error | T8.5 | `tests/db/admin.test.ts` |
| US11 | Reset password: sementara baru + `must_change_password=true` | T8.6 | `tests/db/admin.test.ts` |
| US11 | Nonaktifkan memblokir login berikutnya; sesi aktif ditolak paling lambat saat refresh token | T8.6, T1.2 | `tests/db/admin.test.ts`, `tests/db/auth.test.ts` |
| US11 | Admin tidak bisa melihat profil atau pengukuran akun lain | T0.9, T8.7 | `tests/db/rls.test.ts`, `e2e/admin.spec.ts` |
| US11 | Admin tidak bisa menonaktifkan dirinya sendiri | T8.6 | `tests/db/admin.test.ts` |
| US11 | `SUPABASE_SECRET_KEY` hanya di `lib/supabase/admin.ts` dengan `server-only` | T0.4, T0.10 | `npm run check:bundle`, uji build gagal T0.10 |
| US12 | Bottom nav punya item "Panduan"; nav tetap 5 item (Beranda, Riwayat, Catat, Panduan, Pengaturan) | T8B.4, T8C.3 | `e2e/panduan.spec.ts`, `e2e/a11y.spec.ts` |
| CR 2026-12-05 | `/akun` dan `/pengingat` redirect permanen; `/pengaturan` berisi menu lengkap | T8C.1, T8C.2 | `e2e/pengaturan.spec.ts`, `npm run build` |
| US12 | `/panduan` tanpa sesi ke `/login?next=/panduan` | T8B.3 | `e2e/panduan.spec.ts` |
| US12 | Dua bagian dengan daftar isi ke tiap topik | T8B.1, T8B.3 | `e2e/panduan.spec.ts` |
| US12 | Topik bisa dilipat, anchor membuka topik | T8B.2, T8B.3 | `e2e/panduan.spec.ts` |
| US12 | Tabel kategori memakai `BP_CATEGORY_LABELS`, sama dengan `bpCategory()` | T8B.1, T8B.3 | `lib/panduan-content.test.ts` |
| US12 | Topik tensi rumah: 135/85, pagi dan malam, hari pertama dibuang, ≥ 3 hari, teks status sama dengan kartu | T8B.1 | `lib/panduan-content.test.ts` |
| US12 | Checklist cara ukur satu sumber dengan panel Panduan ukur | T8B.1 | `lib/panduan-content.test.ts`, `e2e/catat.spec.ts` |
| US12 | Tiap topik Rujukan klinis menulis dokumen, tabel atau bab, dan halaman | T8B.1 | `lib/panduan-content.test.ts` |
| US12 | Tanpa nama atau golongan obat, dosis, atau "Anda hipertensi" | T8B.1 | `lib/panduan-content.test.ts` |
| US12 | Penutup "alat bantu mencatat, bukan alat diagnosis" | T8B.3 | `e2e/panduan.spec.ts` |
| US12 | Tiga tautan "Pelajari" ke anchor yang benar | T8B.4 | `e2e/panduan.spec.ts` |
| US12 | 360px tanpa scroll horizontal, teks ≥ 17px, axe 0 serius di kedua tema | T8B.3, T9.3 | `e2e/panduan.spec.ts`, `e2e/a11y.spec.ts` |
| US12 | Terbaca tanpa JavaScript | T8B.2, T8B.3 | `e2e/panduan.spec.ts` |
| US12 | Bagian Rujukan klinis ditinjau 1 dokter | T9.7 | log T9.7 (R37) |

---

## 9. Risks, Assumptions & Blockers

| ID | Type (Risk / Assumption / Open question) | Detail | Blocks | Mitigation or owner | Recommendation |
|---|---|---|---|---|---|
| R1 | Risk | Syarat Gemini free tier: "Do not submit sensitive, confidential, or personal information to the Unpaid Services"; larangan "to provide medical advice"; konten dipakai Google, bisa dibaca reviewer manusia. Owner memilih tetap memakai free tier (2026-11-27) | Fase 7 | Owner menerima risiko (D16). Data minimum, persetujuan, toggle mati, label AI | Perbarui PRD §14 dengan keputusan dan kolom `ai_consent_at` lewat `prd-maker` sebelum fase 7; tinjau ulang jika suatu saat billing diizinkan (paid tier tidak memakai konten) |
| R2 | Risk | Syarat Gemini: pengguna API harus 18+ dan app tidak boleh ditujukan ke < 18 tahun | Fase 7 | Owner | Lihat R3 |
| R3 | Resolved (2026-11-29) | Apakah tombol analisis AI dinonaktifkan untuk profil berumur < 18 tahun atau tanpa tanggal lahir? Owner: ya untuk < 18; tanpa tanggal lahir tetap boleh | Fase 7 | Owner | Ya, nonaktifkan untuk umur < 18 dengan alasan terlihat; profil tanpa tanggal lahir tetap boleh (umur dikirim `null`). Cek sederhana di route dan kartu |
| R4 | Open question | PRD AC US9 menulis "Lighthouse PWA installability lolos", padahal Lighthouse 12+ menghapus kategori PWA. Owner memilih DevTools + install nyata (D23) | Fase 6 | Owner memperbarui PRD | Jalankan `prd-maker` untuk mengganti AC US9 sebelum fase 6 |
| R5 | Resolved | Nama final aplikasi (PRD §14): TensiKami, diputuskan owner 2026-11-27 karena nama "tensiku" di Vercel sudah terpakai | tidak ada | Owner | Selesai |
| R6 | Open question | Logo dan ikon app (PRD §14). Ikon PWA sekarang placeholder | Rilis (T9.7) | Owner / Design | Tetap wordmark + placeholder sampai owner memberi konsep; ganti 3 file ikon saat disetujui |
| R7 | Open question | Chip kategori (D31) per pengukuran rumah, atau cukup status HBPM? (PRD §14) | Rilis (T9.7) | Owner + 1 dokter | Tampilkan sesuai PRD dengan info "Satu kali ukur bukan diagnosis"; ubah hanya jika dokter menolak |
| R8 | Open question | Interpretasi "hari pertama diabaikan" untuk pencatatan terus-menerus (PRD §14) | Rilis (T9.7) | Owner + dokter | Implementasi sesuai PRD (buang hari pertama di setiap rentang); konfirmasi saat menunjukkan PDF ke dokter |
| R9 | Resolved (2026-11-29) | Acuan lebih baru dari PERHI 2021: PNPK Hipertensi Dewasa 2026 (KMK 303/2026). Menjadi acuan utama (PRD v1.2, D31) | Rilis (T9.7) | Owner | Sebelum rilis, cek ulang JDIH Kemenkes dan situs PERHI untuk edisi yang lebih baru |
| R10 | Assumption (resolved, tidak relevan sejak D31) | PRD §14: Tabel 1 ">160" dan ">100". Dicek di PDF halaman 16 (cetak hal. 5): simbol `>` bergaris bawah, artinya ≥. Baris Normal tercetak "85" tanpa "<" (salah cetak; ISH 2020 memakai < 85) | tidak ada | Penyusun rencana, 2026-11-27 | Pakai ≥ 160 / ≥ 100 dan < 85 sesuai PRD; tidak perlu tindakan |
| R11 | Risk | Supabase Free di-pause setelah 7 hari aktivitas rendah; pengingat berhenti (PRD §14) | Fase 6, rilis | Cron memanggil API Supabase tiap menit; T9.9 | Pantau minggu pertama; restore manual dari dashboard jika ter-pause |
| R12 | Risk | Push iOS hanya untuk PWA di Layar Utama dan bisa tertunda mode hemat daya (PRD §14) | Fase 6 | InstallGuide, T6.13 | Uji iPhone nyata 3 hari; catat keterlambatan sebagai keterbatasan iOS |
| R13 | Risk | Kuota Gemini free tier bisa berubah tanpa pemberitahuan; RPD reset tengah malam Pasifik (PRD §14) | Fase 7 | Model dari env, cache, 5/hari/profil, error state | Cek AI Studio saat T7.7 dan setiap ganti model |
| R14 | Risk | `next-themes` 0.4.6 terakhir rilis 2025-03-11 | semua fase UI | Kecil dan stabil; dipakai shadcn | Jika muncul error React terkait skrip, ganti dengan skrip inline kecil ber-nonce (catat deviasi) |
| R15 | Risk | `web-push` 4.0.0 baru (2026-11-10), ESM-only, tanpa tipe bawaan | Fase 6 | Impor named; `@types/web-push` 3.6.4 | Jika ada bug di 4.0.0, pin 3.6.7 (CJS, stabil) dan catat |
| R16 | Resolved | `@react-pdf/renderer` di Web Worker bisa gagal dibundel Turbopack | Fase 5 | Worker terbukti jalan di build Turbopack (Chromium dan WebKit, `e2e/ekspor.spec.ts`) | Ditutup 2026-11-29 |
| R17 | Risk | react-pdf tidak mendukung `font-feature-settings`, jadi angka PDF tidak tabular | Fase 5 | Kolom angka rata kanan | Terima; identitas motif tetap di web |
| R18 | Risk | Rate limit Auth Supabase per IP melihat IP fungsi Vercel, bisa memblokir login semua user saat banyak percobaan | Fase 1 | D20 throttle per username sebelum memanggil Supabase | Pantau `login_throttled`; tidak perlu tindakan untuk skala keluarga |
| R19 | Risk | ESLint 9 sudah lewat jendela maintenance utamanya (v10.0.0 rilis 2026-02-06); dipakai karena peer eslint-config-next | semua | Tool dev saja, tidak masuk runtime | Naik ke ESLint 10 saat plugin di eslint-config-next mendeklarasikan peer ESLint 10 (cek di T0.1 dan T9.1) |
| R20 | Risk | TypeScript 6.0.3, bukan 7.0.2 terbaru | semua | D2 | Naik ke TS 7 saat typescript-eslint mendukung `typescript >= 7` |
| R21 | Risk | Log runtime Vercel Hobby hanya 1 jam | Fase 6, 9 | `net._http_response` 6 jam + screenshot HP | Ambil bukti uji push segera setelah tiap jadwal |
| R22 | Risk | Supabase Free tanpa PITR; backup bergantung pada dump manual | Rilis | T9.5 | Dump manual mingguan oleh owner, disimpan terenkripsi di luar repo |
| R23 | Risk | UU PDP: hak subjek data (akses, hapus) tanpa fitur mandiri di MVP | Rilis | PDF (akses), admin menghapus via SQL (README T9.6) | Terima untuk app keluarga; catat di README |
| R24 | Risk | Vercel Hobby hanya untuk penggunaan non-komersial (PRD §2 anti-goal) | Rilis | Owner | Tetap pemakaian pribadi keluarga |
| R25 | Assumption | `USERNAME_EMAIL_DOMAIN`: domain yang owner kendalikan atau subdomain `.invalid`; Supabase Auth menerima email sintetis tanpa mengirim email (konfirmasi dilewati `email_confirm: true`, reset email tidak dipakai) | Fase 1 | Diverifikasi di T1.2 dan T8.5 | Pakai `tensikami.invalid` jika Supabase menerimanya; jika ditolak, pakai subdomain domain milik owner. Jangan pakai domain milik orang lain |
| R26 | Assumption | Sesi = ≤ 10 menit dari pengukuran pertama sesi; periode sesi = periode pengukuran pertama (D8) | Fase 4 | Penyusun rencana | Konfirmasi ke dokter bersama R8 |
| R27 | Assumption | Rerata HBPM tidak menghitung sesi `lainnya`; rerata dibulatkan ke bilangan bulat sebelum dibandingkan dengan 135/85 (D9) | Fase 4 | Penyusun rencana | Konfirmasi ke dokter bersama R8 |
| R28 | Assumption | Peringatan IGD tampil sebagai dialog di halaman Catat setelah simpan, sebelum pindah ke Beranda | Fase 2 | Penyusun rencana | Murah diubah; pertahankan |
| R29 | Assumption | Pengingat tanpa profil: body notifikasi hanya label, URL `/catat` | Fase 6 | Penyusun rencana | Murah diubah; pertahankan |
| R30 | Assumption | "Lihat semua" di Riwayat menghapus filter rentang (semua data, tanpa paginasi) | Fase 2 | Penyusun rencana | Cukup untuk ribuan baris; tambah paginasi jika daftar terasa lambat |
| R31 | Assumption | Repo GitHub privat sebagai penyimpanan kode saja, tanpa GitHub Actions (billing akun bermasalah, D29); owner menjalankan semua perintah Git (CLAUDE.md global) | Fase 0 | Owner | Pertahankan; gerbang kualitas = `npm run verify` lokal + build Vercel |
| R32 | Assumption | Slot Supabase Free kedua tersedia untuk `tensikami-staging` (Preview) | Fase 0 | Owner | Jika tidak ada slot, Preview tanpa env Supabase (hanya build) dan uji data dilakukan lokal; jangan arahkan Preview ke produksi |
| R33 | Assumption | Teks UI baru di luar PRD (pesan throttle, "Username sudah dipakai.", teks persetujuan AI, panduan izin) ditulis dengan `antislop-copywriting` | Fase 1, 6, 7, 8 | Agent, owner meninjau di exit gate | Owner membaca teks baru di exit gate fase |
| R34 | Tradeoff | Input offline tidak didukung di MVP (PRD §14) | tidak ada | PRD | Pertahankan |
| R35 | Tradeoff | Pengingat lewat pg_cron + route Vercel, bukan Vercel Cron (PRD §14) | tidak ada | PRD | Pertahankan (D11) |
| R36 | Risk | Tanpa email, lupa password bergantung admin (PRD §14) | tidak ada | README reset admin (T9.6) | Diterima untuk app keluarga |
| R37 | Open question | Ringkasan Konsensus di Panduan (PRD §14 v1.1): apakah bahasa awamnya tepat dan aman menurut dokter, terutama 135/85, "hari pertama dibuang", kapan ke dokter | Rilis (T9.7) | Owner + 1 dokter | Terbitkan dengan sumber bab dan halaman di tiap topik dan tes kata terlarang; tunjukkan teks bersama contoh PDF; ubah hanya `lib/panduan-content.ts` jika dokter meminta revisi |
| R38 | Assumption | Panduan memakai fase "8B" (bukan penomoran ulang) dan dikerjakan sesudah fase 8, karena bagian "Cara pakai" menjelaskan pengingat, AI, admin, dan ekspor. Penomoran ulang fase 9 akan mengubah rujukan T9.x di log append-only | Fase 8B | Penyusun rencana | Murah diubah: owner boleh memajukan fase 8B setelah fase 4 (lihat Entry fase 8B); topik fitur yang belum ada ditulis belakangan |
| R39 | Resolved (2026-12-05) | Panduan hanya untuk pengguna login (grup `(app)`) dan tidak dibaca saat offline; pintu masuk berubah menjadi item bottom nav Panduan ditambah tautan "Pelajari" (D33, CR 2026-12-05). Asumsi lama "bukan item bottom nav" tidak berlaku | Fase 8B | Penyusun rencana | Selesai. Pengingat yang kehilangan item nav dipindah ke menu Pengaturan |
| R40 | Risk | Isi bagian Rujukan klinis bisa tertinggal dari revisi PNPK atau PERHI (terkait R9) | Rilis | Owner | Saat R9 dicek, bandingkan juga `lib/bp.ts` dan `lib/panduan-content.ts`; jika ada edisi baru, sinkronkan PRD, referensi, dan isi Panduan bersama |
| R41 | Resolved (2026-11-29) | Ukur pagi sebelum atau sesudah minum obat? PERHI 2021: sesudah; PNPK 2026 hal. 21: sebelum. Keputusan owner: aplikasi hanya mencatat lewat kotak centang dan pilihan Sebelum / Sesudah (D32, T4.0b); teks Panduan menyebut kedua acuan | tidak ada | Owner | Selesai. Dokter tetap meninjau kalimat ini di T9.7 lewat R37 |
| R42 | Resolved (2026-11-29) | Batas DIA 70 membuat nilai seperti 115/75 berlabel "Meningkat" di chip. Owner setuju sesuai referensi PNPK Tabel 2 (PRD §14) | tidak ada | Owner | Selesai. Penjelasan di Panduan topik Kategori ikut ditinjau dokter (R37) |
| R44 | Risk | Migrasi D32 tidak bisa membedakan `medication_taken = false` (belum minum) dari "tidak minum obat"; keduanya menjadi `null`, sehingga data lama berisi "belum minum" hilang maknanya | T4.0b | Penyusun rencana | Terima; fitur baru dipakai sejak 2026-11, data lama sedikit; catat di log T4.0b jumlah baris `false` yang terdampak |
| R43 | Risk | PNPK 2026 tidak konsisten di dalamnya (Tabel 1 ESC/ESH 2018, Tabel 2 ESC 2024, rangkuman Bab IV IMT 20 sampai 25) | Fase 4, 8B | Aturan pemakaian di [referensi-pnpk-hipertensi-2026.md](../referensi-pnpk-hipertensi-2026.md) bagian C | Ikuti referensi; label IMT tetap 18,5 sampai 22,9 |

---

## 10. Definition of Done (every task)

Berlaku untuk setiap task, di atas Verify task itu sendiri:

- [ ] `npm run typecheck` dan `npm run lint` exit 0 tanpa warning baru.
- [ ] Test ditambah atau diperbarui untuk perilaku yang diubah; `npm test` (dan `npm run test:db` jika menyentuh DB) lolos.
- [ ] Empty, loading, dan error state ditangani untuk setiap tampilan data yang disentuh.
- [ ] Tidak ada secret atau modul `server-only` di kode client; `npm run check:bundle` exit 0 setelah build.
- [ ] Task UI: aturan 5.4 terpenuhi, axe lolos di kedua tema, Delivery Gate antislop PASS dengan bukti, guide `modern-web-guidance` yang dipakai dicek.
- [ ] Teks UI sesuai PRD atau sudah lewat `antislop-copywriting`; tanpa em dash.
- [ ] Komentar hanya menjelaskan alasan; tidak ada kode mati atau export tak terpakai.
- [ ] Entri Development Log ditulis dengan bukti; owner diminta commit (agent tidak menjalankan Git yang mengubah index atau history).

---

## 11. Development Log

Ada di [devlog-tensikami.md](devlog-tensikami.md) (append-only). Entri baru ditambahkan di akhir file itu, bukan di sini.

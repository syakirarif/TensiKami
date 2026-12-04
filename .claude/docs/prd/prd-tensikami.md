# PRD: TensiKami, Pencatat Riwayat Tensi Darah

Status: Draft v1.4 · Tanggal: 2026-11-26 · Diperbarui: 2026-12-05 (v1.1: tambah US12 Panduan; v1.2: acuan klinis utama PNPK Hipertensi Dewasa 2026, kategori ESC 2024 dengan "Meningkat"; v1.3: field waktu ukur terhadap obat menggantikan "Sudah minum obat tensi", batas DIA 70 disetujui; v1.4: tab Akun menjadi Pengaturan, Pengingat masuk menu Pengaturan, tab Pengingat menjadi Panduan) · Bahasa produk: Bahasa Indonesia

---

## 1. Overview

**Feature / Project Name:** TensiKami (nama final, diputuskan owner 2026-11-27; domain dan nama project "tensiku" di Vercel sudah dipakai pihak lain)

**Saran nama aplikasi** (arsip; nama terpilih: TensiKami):

| Nama | Alasan |
|------|--------|
| Tensiku (rekomendasi awal, tidak dipakai: nama di Vercel sudah terpakai) | Langsung dipahami orang Indonesia segala usia, termasuk orang tua. Mudah diucapkan ke dokter. |
| Sistola | Diambil dari "sistolik", lebih unik dan terdengar medis tanpa kaku. |
| Nadiku | Hangat dan personal, mencakup tensi dan denyut nadi. |
| Catat Tensi | Paling deskriptif, cocok kalau target utama pengguna lanjut usia. |
| **TensiKami** (terpilih) | Tetap dekat dengan "tensi", dan "Kami" mencerminkan satu akun untuk satu keluarga. |

**Problem Statement:**
Orang yang rutin cek tensi di rumah (penderita hipertensi, lansia, keluarga yang merawat orang tua) biasanya mencatat hasil di kertas, galeri foto, atau tidak mencatat sama sekali. Saat kontrol, dokter butuh riwayat yang rapi per rentang waktu, sedangkan memori alat OMRON terbatas dan tidak bisa dicetak. Akibatnya pola tensi (misalnya pagi selalu tinggi) tidak terlihat, dan konsultasi bergantung pada ingatan pasien.

**Proposed Solution:**
PWA berbahasa Indonesia untuk mencatat hasil tensi (SYS, DIA, PULSE, waktu) untuk beberapa anggota keluarga dalam satu akun, menampilkan grafik dan analisis AI di dasbor, mengirim pengingat ukur ke HP, dan mengekspor riwayat ke PDF untuk dibawa ke dokter.

**AI Build Summary:**
> Build a Next.js 16 (App Router, TypeScript) + Supabase PWA in Bahasa Indonesia, deployed on Vercel Hobby and Supabase Free. One login account (username + password, accounts created by an admin, no public sign-up) manages multiple person profiles. Users record blood pressure readings (systolic, diastolic, pulse, measured-at, cuff-wrap OK, irregular heartbeat, note), view a line chart and home blood pressure (HBPM) averages on a dashboard following the Indonesian national hypertension guideline PNPK Hipertensi Dewasa 2026 (KMK HK.01.07/MENKES/303/2026), with the PERHI 2021 consensus as a supplementary source (clinic categories per reading: Normal < 120/70, Meningkat 120/70 to 139/89, Hipertensi derajat 1 and 2; home threshold 135/85 on morning/evening averages), request an on-demand Gemini analysis that is always labeled "Dibuat oleh AI", export a selected profile's readings in a date range to PDF (client-side with @react-pdf/renderer), and set multiple daily reminder times delivered as Web Push notifications (VAPID, triggered every minute by Supabase pg_cron + pg_net calling a protected Vercel route). Include a static in-app guide page (`/panduan`, no database) with a short "how to use TensiKami" part and a summary of the clinical references the app follows, PNPK 2026 first and PERHI 2021 where PNPK is silent (categories, home BP threshold, measurement protocol, lifestyle, when to see a doctor), written in Bahasa Indonesia and citing the source, chapter or table, and page. Enforce Row Level Security on every table. Never expose the Gemini key or Supabase secret key to the client. Everything must run on free plans with no payment method.

---

## 2. Goals & Success Metrics

**Primary Goal:** Pengguna bisa membawa riwayat tensi yang lengkap dan rapi ke dokter tanpa mencatat manual.

**Success Metrics:**
- Mencatat 1 pengukuran dari buka aplikasi sampai tersimpan: ≤ 20 detik di HP.
- ≥ 95% notifikasi pengingat tiba ≤ 2 menit dari jam yang diatur (Android Chrome, PWA terpasang).
- PDF 90 hari data (± 180 pengukuran) selesai dibuat ≤ 5 detik di HP kelas menengah.

**Anti-goals:**
- Bukan alat diagnosis. Aplikasi tidak memberi diagnosis, dosis obat, atau keputusan pengobatan.
- Bukan integrasi Bluetooth dengan alat OMRON (input manual saja).
- Bukan aplikasi komersial atau multi-tenant publik (Vercel Hobby hanya untuk penggunaan non-komersial).
- Bukan pengganti rekam medis klinik.

---

## 3. Scope & Constraints

**In scope:**
- Login username + password. Akun dibuat dan di-reset oleh admin.
- Banyak profil (orang) per akun, misalnya Saya, Bapak, Ibu. Tiap profil punya data diri (nama lengkap, nama panggilan, jenis kelamin, tanggal lahir, tinggi, berat) untuk konteks AI dan PDF.
- CRUD pengukuran tensi sesuai field di layar OMRON.
- Dasbor: grafik, ringkasan statistik, kategori tensi, analisis AI on-demand.
- Ekspor PDF per profil dan rentang tanggal.
- Banyak pengingat harian per akun, dikirim sebagai Web Push ke HP.
- PWA: bisa di-install, app shell tetap terbuka saat offline.
- Tema terang dan gelap (ikut sistem, bisa diubah).
- Halaman Panduan: panduan singkat cara memakai TensiKami dan ringkasan rujukan klinis aplikasi (PNPK Hipertensi Dewasa 2026, dilengkapi Konsensus PERHI 2021). Isi statis, bukan data pengguna.

**Out of scope (MVP):**
- Panduan interaktif (tur langkah demi langkah, video, tanya jawab dengan AI) dan pencarian di dalam Panduan.
- Isi rujukan klinis di luar yang dipakai aplikasi: obat antihipertensi, stratifikasi risiko, ABPM, hipertensi resisten (daftar lengkap di bagian B dari [referensi-pnpk-hipertensi-2026.md](../referensi-pnpk-hipertensi-2026.md), [referensi-konsensus-perhi-2021.md](../referensi-konsensus-perhi-2021.md), dan [referensi-inash-2024-hipertensi-resisten.md](../referensi-inash-2024-hipertensi-resisten.md)).
- Panduan yang bisa dibaca saat offline (D12 melarang cache halaman ber-sesi; Panduan ikut aturan itu).
- Pendaftaran publik dan reset password mandiri via email.
- Input offline yang disinkronkan belakangan.
- Berbagi profil antar akun (misalnya anak dan orang tua beda akun).
- Scan foto layar OMRON (OCR).
- Bahasa selain Indonesia.

**Technical constraints:**
- Platform: web/PWA. Target utama Android Chrome dan iOS Safari 16.4+ (push di iOS hanya jika PWA sudah ditambahkan ke Layar Utama).
- Auth: Supabase Auth email/password di belakang layar. Username dipetakan ke email sintetis `<username>@<USERNAME_EMAIL_DOMAIN>`. Sign-up publik dimatikan di dashboard Supabase.
- Aksesibilitas: WCAG 2.2 AA. Pengguna bisa lansia: teks dasar ≥ 17px, tap target ≥ 48px.
- Offline: app shell dan halaman fallback saja. Input butuh koneksi.
- Free plan:
  - Vercel Hobby: non-komersial, cron bawaan hanya 1x/hari, karena itu pengingat memakai pg_cron Supabase.
  - Supabase Free: 500 MB DB, project di-pause setelah 7 hari tidak aktif.
  - Gemini API free tier: kuota per project (cek AI Studio). Konten free tier dapat dipakai Google untuk meningkatkan produk.
- Data kesehatan: data pribadi sensitif menurut UU PDP. Minimalkan data yang dikirim ke Gemini (tanpa nama, tanpa username).

---

## 4. Jobs to Be Done (JTBD)

| ID | Job Statement |
|----|---------------|
| J1 | Ketika saya baru selesai ukur tensi, saya ingin mencatat angkanya dalam beberapa detik, supaya riwayat saya lengkap tanpa repot. |
| J2 | Ketika jadwal kontrol ke dokter tiba, saya ingin mencetak riwayat tensi rentang tertentu, supaya dokter bisa menilai pola dan menyesuaikan pengobatan. |
| J3 | Ketika saya merawat orang tua, saya ingin mencatat dan melihat tensi tiap anggota keluarga secara terpisah, supaya data tidak tercampur. |
| J4 | Ketika saya sering lupa ukur, saya ingin diingatkan di HP pada jam tertentu (pagi dan malam), supaya pengukuran rutin. |
| J5 | Ketika melihat banyak angka, saya ingin ringkasan dan penjelasan sederhana, supaya saya paham apakah tensi saya membaik dan kapan perlu ke dokter. |
| J6 | Ketika baru memakai aplikasi atau tidak paham arti kategori dan angka 135/85, saya ingin penjelasan singkat beserta acuan resminya, supaya saya tahu cara memakai aplikasi dan percaya pada angka yang tampil. |

---

## 5. User Stories

| ID | Role | Action | Benefit | JTBD Ref |
|----|------|--------|---------|----------|
| US1 | Pengguna | Saya ingin login dengan username dan password | supaya data saya terlindungi | J1 |
| US2 | Pengguna | Saya ingin mencatat SYS, DIA, PULSE, dan waktu ukur | supaya riwayat tersimpan | J1 |
| US3 | Pengguna | Saya ingin melihat, mengubah, dan menghapus riwayat | supaya salah ketik bisa diperbaiki | J1 |
| US4 | Pengguna | Saya ingin membuat beberapa profil dan berpindah antar profil | supaya data tiap anggota keluarga terpisah | J3 |
| US5 | Pengguna | Saya ingin melihat grafik dan ringkasan tensi di dasbor | supaya tren terlihat sekilas | J5 |
| US6 | Pengguna | Saya ingin meminta analisis AI dari riwayat tensi | supaya saya dapat penjelasan dan saran umum | J5 |
| US7 | Pengguna | Saya ingin mengekspor PDF untuk profil dan rentang tanggal tertentu | supaya bisa dibawa ke dokter | J2 |
| US8 | Pengguna | Saya ingin mengatur lebih dari satu pengingat harian | supaya ingat ukur pagi dan malam | J4 |
| US9 | Pengguna | Saya ingin memasang aplikasi di Layar Utama HP | supaya terasa seperti aplikasi biasa dan bisa menerima notifikasi | J4 |
| US10 | Pengguna | Saya ingin mengganti password sendiri | supaya password sementara dari admin tidak dipakai terus | J1 |
| US11 | Admin | Saya ingin membuat akun, mereset password, dan menonaktifkan akun | supaya hanya orang yang saya izinkan yang bisa masuk | J1 |
| US12 | Pengguna | Saya ingin membaca panduan singkat tentang aplikasi dan ringkasan rujukan klinisnya (PNPK 2026 dan Konsensus PERHI 2021) | supaya saya paham cara memakai TensiKami dan dasar klinis angka yang tampil | J6 |

---

## 6. Proposed Experience

**Design Read:** Reading this as: utilitas kesehatan pribadi untuk keluarga Indonesia (termasuk lansia), dengan bahasa visual tenang dan klinis tapi hangat, dial ENERGY 1 / RHYTHM 1 / MOTION 1.
- ENERGY 1: aplikasi dibuka saat tubuh sedang diukur. Tenang lebih penting dari mencolok.
- RHYTHM 1: layar yang konsisten mudah dipelajari pengguna lansia.
- MOTION 1: hanya transisi state dan hover. Tanpa animasi dekoratif.

**Design Direction:**
- Mental model: "buku catatan tensi" yang meniru urutan layar alat OMRON. Urutan input SYS, DIA, PULSE dari atas ke bawah sama persis dengan alat, sehingga pengguna menyalin tanpa berpikir.
- Identity motif: angka tensi ditampilkan besar dengan tabular figures, format `120/80` dengan `64 bpm` di bawahnya, seperti layar alat. Motif ini dipakai di kartu pengukuran terakhir, daftar riwayat, dan PDF.
- Tipografi: Plus Jakarta Sans (via `next/font`). Alasan: dirancang untuk identitas Jakarta, terbaca baik di ukuran besar, punya tabular numerals untuk angka tensi.
- Warna: 1 netral hangat (latar), 1 warna inti teal tua untuk aksi utama, dan warna kategori tensi sebagai warna semantik (bukan dekorasi). Kategori selalu disertai teks label, tidak pernah hanya warna.
- Tema: ikut sistem, bisa diganti di halaman Pengaturan. Kedua tema wajib lolos kontras AA.
- Logo: belum ada. Pakai wordmark teks "TensiKami" sampai owner menyetujui logo (lihat Open Questions).
- Navigasi mobile: bottom nav 5 item: Beranda, Riwayat, **Catat** (aksi utama, tengah), Panduan, Pengaturan. Desktop: side rail dengan item yang sama.
- Profil aktif: pemilih profil di header (chip nama + dropdown), berlaku untuk Beranda, Riwayat, Catat, dan Ekspor.
- Panduan mendapat item bottom nav sendiri dan tidak memakai profil aktif. Pengingat tidak mendapat item bottom nav; halaman Pengingat dibuka dari menu di halaman Pengaturan (`/pengaturan/pengingat`).

**Acuan klinis (urutan prioritas):**
1. **PNPK Tata Laksana Hipertensi Dewasa 2026** (KMK HK.01.07/MENKES/303/2026, 17 April 2026). Pedoman nasional resmi, acuan utama. Ringkasan: [referensi-pnpk-hipertensi-2026.md](../referensi-pnpk-hipertensi-2026.md).
2. **Konsensus Penatalaksanaan Hipertensi 2021** (Update Konsensus PERHI 2019). Dipakai untuk hal yang tidak dirinci PNPK. Ringkasan: [referensi-konsensus-perhi-2021.md](../referensi-konsensus-perhi-2021.md).
3. **Panduan Hipertensi Resisten InaSH 2024.** Pelengkap untuk ukuran manset, obat bebas yang menaikkan TD, dan tanda ke dokter. Ringkasan: [referensi-inash-2024-hipertensi-resisten.md](../referensi-inash-2024-hipertensi-resisten.md).

Jika sumber berbeda, PNPK didahulukan. Perbedaan yang belum diputuskan dokter dicatat di Section 14.

**Kategori per pengukuran (chip, warna titik grafik, tabel PDF).** Keputusan owner 2026-11-29 (opsi C1-c): batas bawah dari ESC 2024 (PNPK Tabel 2, hal. 9), derajat dari PNPK (hal. 28–29). Kategori diambil dari nilai yang lebih berat antara SYS dan DIA:

| Kategori | SYS (mmHg) | | DIA (mmHg) | Sumber |
|----------|-----------|---|-----------|--------|
| Normal | < 120 | dan | < 70 | PNPK Tabel 2 (ESC 2024, *non-elevated*) |
| Meningkat | 120–139 | dan/atau | 70–89 | PNPK Tabel 2 (ESC 2024, *elevated*) |
| Hipertensi derajat 1 | 140–159 | dan/atau | 90–99 | PNPK hal. 28–29 |
| Hipertensi derajat 2 | ≥ 160 | dan/atau | ≥ 100 | PNPK hal. 29 |

- Ini klasifikasi klinik. Chip diberi tooltip "Acuan klasifikasi klinik PNPK Hipertensi 2026. Satu kali ukur bukan diagnosis."
- "Meningkat" artinya di atas normal tetapi belum masuk hipertensi. Teks penjelasan di popover: "Tekanan darah di atas normal, belum termasuk hipertensi. Terus pantau dan jaga pola hidup."
- Batas DIA 70 membuat banyak nilai seperti 115/75 masuk "Meningkat". Ini sesuai ESC 2024 dan perlu dijelaskan di Panduan (lihat Section 14).
- Derajat 3 (≥ 180/110) tidak menjadi chip sendiri. Nilai itu sudah memicu peringatan IGD dan tetap berlabel derajat 2.
- Aplikasi tidak pernah menulis "Anda hipertensi".

**Rerata tensi rumah (HBPM).** PNPK Tabel 10 (hal. 22) dan Bab III C.4.a (hal. 20–21), sama dengan Tabel 3 dan Bab 5 PERHI 2021. Ini angka utama untuk dokter:
- Batas: rerata HBPM ≥ 135 dan/atau ≥ 85 mmHg.
- Rerata HBPM juga dibandingkan dengan batas rumah ESC 2024 (PNPK Tabel 2): < 120/70 normal, 120/70 sampai < 135/85 meningkat.
- Cara hitung di rentang terpilih:
  1. Buang data dari hari pertama yang punya pengukuran.
  2. Hitung rerata pagi dan rerata malam secara terpisah, plus rerata gabungan.
- Data dianggap cukup jika ada ≥ 3 hari berbeda setelah hari pertama dibuang. Anjuran PNPK dan PERHI: 7 hari.
- Data belum cukup: tampilkan "Butuh pengukuran minimal 3 hari (dianjurkan 7 hari) untuk rerata tensi rumah."
- Status (dari rerata gabungan, nilai yang lebih berat antara SYS dan DIA):
  - < 120/70: "Di bawah batas tensi rumah (135/85). Dalam rentang normal."
  - 120/70 sampai < 135/85: "Di bawah batas tensi rumah (135/85), tetapi di atas normal. Terus pantau."
  - ≥ 135/85: "Di atas batas tensi rumah (135/85). Bawa data ini ke dokter."

**Sesi pengukuran.** PNPK dan PERHI menganjurkan minimal 2 kali ukur per sesi dengan jeda 1 menit.
- Pengukuran pada profil yang sama dengan jarak ≤ 10 menit dihitung 1 sesi.
- Nilai sesi = rerata pengukuran di dalamnya.
- Grafik dan rerata HBPM memakai nilai sesi. Riwayat tetap menampilkan tiap pengukuran.

**Key Screens / States:**
- Login: username, password, tombol "Masuk". Tanpa link daftar. Teks bantuan: "Lupa password? Hubungi admin."
- Ganti password wajib: muncul setelah login pertama dengan password sementara.
- Beranda (dasbor):
  - Kartu pengukuran terakhir (angka besar, kategori, waktu relatif).
  - Grafik garis SYS dan DIA (+ PULSE di toggle), rentang 7 / 30 / 90 hari, garis acuan 135/85.
  - Kartu "Rerata tensi rumah": rerata HBPM pagi, malam, dan gabungan, plus status terhadap 135/85.
  - Ringkasan: min, maks, jumlah pengukuran, rerata nadi, rerata tekanan nadi (SYS − DIA).
  - Kartu Analisis AI dengan tombol "Buat analisis AI" dan label tetap "Dibuat oleh AI (Gemini). Bukan diagnosis medis. Konsultasikan dengan dokter."
- Catat: form 3 angka besar + waktu ukur + periode (Pagi / Malam / Lainnya) + opsi lanjutan. Tombol "Simpan pengukuran".
  - Panel "Panduan ukur" (bisa dilipat, terbuka di 3 kunjungan pertama) berisi checklist PNPK Bab III C.3–C.4 (hal. 16–21), sama dengan Bab 3 dan Bab 5 PERHI 2021:
    - Duduk bersandar, kaki menapak, lengan di meja setinggi jantung.
    - Istirahat 2 menit. Tidak kafein, rokok, atau olahraga 30 menit sebelumnya.
    - Tidak menahan buang air. Manset langsung di kulit, tidak di atas baju.
    - Tidak bicara dan tidak menyilangkan kaki.
    - Pagi: 1 jam setelah bangun, sebelum sarapan. Malam: sebelum tidur.
    - Jika minum obat tensi: centang "Saya minum obat tensi" di Opsi lanjutan, lalu pilih ukur sebelum atau sesudah minum obat. (PNPK 2026 menyebut ukur pagi *sebelum* minum obat, PERHI 2021 menyebut *sesudah*. Aplikasi tidak memilih salah satu, hanya mencatat supaya dokter bisa membandingkan.)
- Riwayat: daftar dikelompokkan per tanggal, filter rentang, aksi ubah dan hapus. Tombol "Ekspor PDF" di header.
- Ekspor PDF: pilih profil, rentang (7 hari, 30 hari, 90 hari, atau tanggal kustom), pratinjau jumlah data, tombol "Unduh PDF".
- Pengingat (`/pengaturan/pengingat`, dibuka dari menu Pengaturan): daftar pengingat (label, jam, hari, toggle aktif), tombol "Tambah pengingat", status izin notifikasi, panduan install untuk iOS.
- Profil: daftar profil (nama panggilan, umur, kelengkapan data diri), tambah, ubah, hapus. Profil dengan data diri belum lengkap menampilkan teks "Lengkapi data diri agar analisis AI lebih akurat." + tombol "Lengkapi data".
- Pengaturan (`/pengaturan`): daftar menu ke Pengingat, Profil, dan Admin (khusus admin), plus ganti password, tema, dan keluar. Route `/akun` dialihkan permanen ke `/pengaturan`, dan `/pengingat` ke `/pengaturan/pengingat`.
- Panduan (`/panduan`, item bottom nav, perlu login, isi statis): daftar isi di atas dengan dua bagian. Tiap topik berupa blok bisa dilipat (`<details>`) dengan `id` untuk tautan langsung (`/panduan#kategori`). Bagian Rujukan klinis selalu memuat sumber dan nomor halaman.
  - **A. Cara pakai TensiKami** (`#cara-pakai`), singkat, tiap topik ≤ 5 kalimat:
    1. Mencatat pengukuran: urutan SYS, DIA, PULSE sama dengan layar alat; ukur 2 kali dan pakai "Catat pengukuran ke-2".
    2. Satu akun, banyak profil: pindah profil lewat chip di header; data tiap profil terpisah.
    3. Membaca Beranda: kartu pengukuran terakhir, grafik per sesi, rerata tensi rumah, ringkasan.
    4. Ekspor PDF untuk dokter.
    5. Pengingat dan memasang aplikasi di Layar Utama (iOS wajib dipasang dulu agar notifikasi tiba).
    6. Analisis AI: data apa yang dikirim (tanpa nama), label "Dibuat oleh AI", bukan diagnosis.
    7. Data dan privasi: data milik akun sendiri, admin tidak bisa membaca data tensi; lupa password: hubungi admin.
  - **B. Rujukan klinis** (`#konsensus`), ringkasan dengan bahasa awam, tiap topik menyebut sumber, bab atau tabel, dan halaman:
    1. Tentang rujukan (`#tentang-konsensus`): PNPK Hipertensi Dewasa 2026 (Kementerian Kesehatan, pedoman nasional, acuan utama) dan Konsensus PERHI 2021 (pelengkap); alasan dipakai sebagai rujukan.
    2. Kategori tekanan darah (`#kategori`): tabel sama persis dengan chip kategori (PNPK Tabel 2 hal. 9 dan hal. 28–29). Menjelaskan arti "Meningkat" dan kenapa DIA 70–89 sudah masuk "Meningkat". Catatan: klasifikasi klinik, satu kali ukur bukan diagnosis.
    3. Tensi rumah 135/85 (`#tensi-rumah`): PNPK Tabel 10 (hal. 22), cara rerata dihitung (pagi dan malam terpisah, hari pertama dibuang, minimal 3 hari, dianjurkan 7 hari), arti tiga status di kartu. Penjelasan singkat kenapa ukur di rumah penting (*white coat* dan *masked hypertension*, PNPK hal. 55–56).
    4. Cara ukur yang benar (`#cara-ukur`): checklist yang sama dengan panel "Panduan ukur" di Catat, ditambah ukuran manset (lingkar lengan > 32 cm; tabel ukuran InaSH 2024 hal. 8), kalibrasi alat 6 sampai 12 bulan, dan catatan bahwa tensimeter digital kurang akurat pada gangguan irama jantung seperti fibrilasi atrium (PNPK hal. 17).
    5. Gaya hidup (`#gaya-hidup`): PNPK Bab III D.1–3 dan Tabel 18 (garam < 5 g/hari, pola makan DASH, berat badan, olahraga, rokok), dilengkapi PERHI Bab 11.1 (alkohol).
    6. Kapan ke dokter (`#kapan-ke-dokter`): rerata tensi rumah ≥ 135/85, naik mendadak, usia < 40 dengan nilai derajat 2, TD tinggi selama 3 bulan berturut-turut (PNPK hal. 86), dan tanda bahaya IGD (teks sama dengan peringatan ≥ 180/110).
    7. Yang tidak dibahas aplikasi (`#batasan`): diagnosis, obat dan dosis, stratifikasi risiko, hipertensi resisten.
  - Penutup halaman: "TensiKami adalah alat bantu mencatat, bukan alat diagnosis. Keputusan pengobatan ada di dokter."
  - Tautan "Pelajari" ke Panduan: di popover BpCategoryChip (`#kategori`), kartu "Rerata tensi rumah" (`#tensi-rumah`), dan panel "Panduan ukur" di Catat (`#cara-ukur`).
- Admin: daftar akun, "Buat akun", "Reset password", "Nonaktifkan".
- Empty state:
  - Beranda tanpa data: "Belum ada pengukuran untuk <nama profil>." + tombol "Catat pengukuran pertama".
  - Analisis AI dengan < 5 pengukuran: "Analisis butuh minimal 5 pengukuran. Saat ini: 2."
  - Riwayat kosong di rentang terpilih: "Tidak ada pengukuran di rentang ini." + tombol "Lihat semua".
  - Ekspor dengan 0 data: tombol "Unduh PDF" nonaktif + teks "Tidak ada data di rentang ini."
  - Pengingat kosong: "Belum ada pengingat. Pedoman hipertensi menganjurkan ukur pagi (1 jam setelah bangun) dan malam (sebelum tidur)." + tombol "Tambah pengingat pagi dan malam" (membuat 2 pengingat 06.00 dan 21.00 yang bisa diubah).
- Error state:
  - Gagal simpan: pesan inline di atas tombol, isian tidak hilang, tombol "Coba lagi".
  - Offline: banner "Kamu sedang offline. Pengukuran belum bisa disimpan." Tombol simpan nonaktif.
  - AI gagal atau kuota habis: "Analisis AI sedang tidak tersedia. Coba lagi nanti." Analisis terakhir tetap tampil.
  - Izin notifikasi ditolak: panduan cara mengaktifkan dari pengaturan browser.
  - Sesi habis: arahkan ke Login, lalu kembali ke halaman semula.
- Loading state: skeleton untuk kartu dan grafik di Beranda dan Riwayat. Tombol aksi menampilkan spinner + teks ("Menyimpan…", "Membuat analisis…", "Menyiapkan PDF…") dan nonaktif selama proses.

**Interaction Model:**
- Primary flow (catat):
  1. Pengguna membuka aplikasi (atau tap notifikasi pengingat, langsung ke Catat).
  2. Profil aktif sudah terpilih (profil terakhir dipakai).
  3. Isi SYS, tekan "Next" di keyboard angka, isi DIA, lalu PULSE.
  4. Chip kategori muncul langsung saat SYS dan DIA terisi.
  5. Waktu ukur otomatis "sekarang", bisa diubah.
  6. Tap "Simpan pengukuran". Toast "Tersimpan" dengan aksi "Catat pengukuran ke-2".
  7. Aksi itu membuka form baru dengan profil, periode, dan lengan yang sama, serta waktu ukur +1 menit.
  8. Jika SYS pengukuran ke-2 berbeda > 10 mmHg dari pengukuran ke-1, tampilkan "Selisih lebih dari 10 mmHg. Disarankan ukur sekali lagi."
  9. Tanpa aksi lanjutan, kembali ke Beranda.
- Flow ekspor: Riwayat → "Ekspor PDF" → pilih profil + rentang → "Unduh PDF" → file `tensi-<nama>-<dari>-<sampai>.pdf` diunduh atau dibuka lewat share sheet.
- Input angka: `inputmode="numeric"`, `enterkeyhint="next"`, tanpa auto-advance (SYS bisa 2 atau 3 digit).
- Hapus pengukuran: dialog konfirmasi. Hapus profil: dialog yang meminta mengetik nama profil karena semua pengukurannya ikut terhapus.
- Peringatan tensi sangat tinggi (≥ 180 atau ≥ 110) setelah simpan: "Tensi sangat tinggi. Ukur ulang setelah 5 menit duduk tenang. Jika tetap tinggi atau ada nyeri dada, sesak, sakit kepala hebat, gangguan penglihatan, atau lemah sebelah badan, segera ke IGD." (Gejala mengikuti PNPK Bab III D.8.b, hal. 48.)

**Accessibility Notes:**
- Semua kontrol bisa dijangkau Tab, aktif dengan Enter/Space, dialog tertutup dengan Escape, fokus terlihat jelas.
- Setiap field punya `<label>` terlihat. Pesan error terhubung via `aria-describedby`.
- Grafik punya ringkasan teks (`aria-label` berisi rata-rata dan tren) dan tabel alternatif di Riwayat.
- Kontras teks ≥ 4.5:1 di kedua tema. Kategori tidak hanya dibedakan warna.
- Hormati `prefers-reduced-motion`. Zoom tidak diblokir.

**Figma / Design Link:** [placeholder: tambahkan link saat tersedia]

---

## 7. Component Inventory

| Component | Type | Description | Linked Stories |
|-----------|------|-------------|----------------|
| LoginForm | Form | Username + password, error "Username atau password salah" | US1 |
| ChangePasswordForm | Form | Password lama, baru, konfirmasi. Mode wajib setelah login pertama | US10 |
| AppShell | Layout | Header + bottom nav (mobile) / side rail (desktop) | Semua |
| ProfileSwitcher | Navigation | Chip nama panggilan profil aktif + dropdown, simpan pilihan di cookie | US4 |
| BottomNav | Navigation | Beranda, Riwayat, Catat, Panduan, Pengaturan | Semua |
| ReadingForm | Form | SYS, DIA, PULSE, waktu ukur, opsi lanjutan (manset OK, detak tidak teratur, catatan) | US2, US3 |
| BpCategoryChip | Display | Label + warna kategori Section 6 (PNPK 2026, ESC 2024), tooltip "Acuan klasifikasi klinik" | US2, US5 |
| MeasurementGuide | Display | Checklist panduan ukur konsensus, bisa dilipat | US2 |
| HomeBpCard | Display | Rerata tensi rumah pagi/malam/gabungan + status terhadap 135/85 + pesan data belum cukup | US5, US7 |
| LatestReadingCard | Display | Angka besar `120/80`, `64 bpm`, kategori, waktu | US5 |
| BpChart | Display | Line chart SYS/DIA/PULSE + garis acuan 135/85 | US5 |
| RangeTabs | Navigation | 7 / 30 / 90 hari, tersimpan di URL | US5, US7 |
| StatsSummary | Display | Min, maks, jumlah, rerata nadi, rerata tekanan nadi | US5, US7 |
| AiInsightCard | Display | Hasil analisis, waktu dibuat, label AI tetap, tombol buat ulang | US6 |
| ReadingList | Display | Daftar per tanggal dengan aksi ubah/hapus | US3 |
| ConfirmDialog | Modal | Konfirmasi hapus, varian ketik-nama untuk hapus profil | US3, US4 |
| ExportForm | Form | Profil, rentang tanggal, jumlah data, tombol "Unduh PDF" | US7 |
| ReportDocument | Display | Dokumen @react-pdf/renderer: header, ringkasan, grafik SVG, tabel | US7 |
| ReminderList | Display | Daftar pengingat + toggle aktif | US8 |
| ReminderForm | Modal | Label, jam, hari dalam seminggu, profil (opsional) | US8 |
| PushPermissionBanner | Display | Status izin + tombol "Aktifkan notifikasi" | US8, US9 |
| InstallGuide | Display | Panduan "Tambahkan ke Layar Utama" untuk iOS dan Android | US9 |
| ProfileForm | Modal | Nama lengkap, nama panggilan, jenis kelamin, tanggal lahir, tinggi badan (cm), berat badan (kg), IMT terhitung otomatis | US4, US6, US7 |
| GuideSection | Display | Satu topik Panduan: `<details>` dengan judul, isi, `id` anchor, dan baris sumber (bab, halaman) | US12 |
| GuideLink | Navigation | Tautan "Pelajari" ke bagian Panduan (`/panduan#<id>`), dipakai di BpCategoryChip, HomeBpCard, MeasurementGuide | US12 |
| ThemeToggle | Action | Sistem / Terang / Gelap | Pengaturan |
| SettingsMenu | Navigation | Daftar menu Pengaturan: Pengingat, Profil, Admin (khusus admin), ganti password, tema, keluar | US8, US10, US11, US12 |
| OfflineBanner | Display | Muncul saat `navigator.onLine` false | US2 |
| EmptyState | Display | Komponen generik: pesan + aksi | Semua |
| AdminUserTable | Display | Daftar akun, status aktif, aksi | US11 |
| AdminCreateUserForm | Modal | Username, nama tampilan, password sementara | US11 |
| AdminResetPasswordDialog | Modal | Set password sementara baru | US11 |

---

## 8. Data Models

Postgres (Supabase). Semua waktu `timestamptz` dalam UTC. Zona waktu tampilan dari `app_users.timezone`.

```typescript
type Role = 'admin' | 'user';

interface AppUser {                 // table: app_users
  id: string;                       // UUID, PK = auth.users.id
  username: string;                 // unique, lowercase, ^[a-z0-9_]{3,20}$
  displayName: string;
  role: Role;                       // default 'user'
  timezone: string;                 // IANA, default 'Asia/Jakarta'
  mustChangePassword: boolean;      // true saat dibuat/di-reset admin
  isActive: boolean;                // false = login ditolak (juga ban di Supabase Auth)
  createdAt: string;                // ISO8601
  updatedAt: string;                // ISO8601
}

interface Profile {                 // table: profiles (orang yang diukur)
  id: string;                       // UUID
  ownerId: string;                  // FK app_users.id, on delete cascade
  fullName: string;                 // wajib, 1..100 karakter, tampil di PDF
  nickname: string;                 // wajib, 1..30 karakter, tampil di ProfileSwitcher dan notifikasi
  sex: 'L' | 'P' | null;            // Laki-laki / Perempuan
  birthDate: string | null;         // YYYY-MM-DD, >= 1900-01-01, tidak di masa depan. Umur dihitung, tidak disimpan
  heightCm: number | null;          // numeric(4,1), check 50..250
  weightKg: number | null;          // numeric(4,1), check 2..300
  weightUpdatedAt: string | null;   // ISO8601, di-set saat weightKg berubah. Berat bisa berubah, dokter perlu tahu kapan diukur
  createdAt: string;
  updatedAt: string;
}

interface Reading {                 // table: readings
  id: string;                       // UUID
  profileId: string;                // FK profiles.id, on delete cascade
  measuredAt: string;               // ISO8601, tidak boleh > now() + 5 menit
  systolic: number;                 // smallint, check 50..299, > diastolic
  diastolic: number;                // smallint, check 30..200
  pulse: number;                    // smallint, check 30..200
  period: 'pagi' | 'malam' | 'lainnya'; // default dari jam: 03.00–11.59 pagi, 17.00–02.59 malam, sisanya lainnya. Bisa diubah user
  arm: 'kiri' | 'kanan' | null;     // PNPK Tabel 9 dan PERHI 2021: ukur kedua lengan di awal, pakai lengan dengan TD lebih tinggi
  medicationTiming: 'sebelum' | 'sesudah' | null; // null = tidak minum obat atau tidak dicatat. PNPK 2026: ukur pagi sebelum obat; PERHI 2021: sesudah. Aplikasi hanya mencatat
  cuffOk: boolean | null;           // ikon "OK" manset di layar OMRON; null = tidak diisi
  irregularHeartbeat: boolean;      // ikon detak tidak teratur OMRON, default false
  note: string | null;              // maks 500 karakter
  createdAt: string;
  updatedAt: string;
}
// index: readings (profile_id, measured_at desc)

interface Reminder {                // table: reminders
  id: string;
  ownerId: string;                  // FK app_users.id
  profileId: string | null;         // jika diisi, teks notifikasi menyebut nama profil
  label: string;                    // contoh "Tensi pagi", maks 40
  timeLocal: string;                // 'HH:mm', di zona app_users.timezone
  daysOfWeek: number[];             // 0=Minggu..6=Sabtu, default semua
  enabled: boolean;
  lastSentDate: string | null;      // YYYY-MM-DD lokal, cegah kirim ganda di hari yang sama
  createdAt: string;
  updatedAt: string;
}

interface PushSubscription {        // table: push_subscriptions (1 per device/browser)
  id: string;
  ownerId: string;                  // FK app_users.id
  endpoint: string;                 // unique
  p256dh: string;
  auth: string;
  userAgent: string | null;
  createdAt: string;
}

interface AiInsight {               // table: ai_insights (cache hasil Gemini)
  id: string;
  profileId: string;                // FK profiles.id, on delete cascade
  rangeStart: string;               // ISO8601
  rangeEnd: string;                 // ISO8601
  readingCount: number;
  model: string;                    // nilai GEMINI_MODEL saat dibuat
  content: AiInsightContent;        // jsonb
  createdAt: string;
}

interface AiInsightContent {        // juga dipakai sebagai responseSchema Gemini
  ringkasan: string;                // 2–3 kalimat
  pola: string[];                   // contoh "Tensi pagi rata-rata 10 mmHg lebih tinggi dari malam"
  saran: string[];                  // gaya hidup umum, tanpa obat atau dosis
  kapanKeDokter: string;
  keterbatasanData: string | null;  // contoh "Hanya 6 pengukuran dalam 30 hari"
}
```

**RLS (wajib aktif di semua tabel):**
- `app_users`: user baca/ubah baris sendiri (hanya `display_name`, `timezone`). Admin baca semua via fungsi `is_admin()` (security definer). Perubahan `role`, `is_active`, `must_change_password` hanya lewat server action dengan secret key.
- `profiles`, `reminders`, `push_subscriptions`: `owner_id = auth.uid()`.
- `readings`, `ai_insights`: `exists (select 1 from profiles p where p.id = profile_id and p.owner_id = auth.uid())`.
- Admin **tidak** bisa membaca `profiles`, `readings`, atau `ai_insights` milik akun lain.

**Trigger:** saat `app_users` dibuat, buat 1 profil default dengan `full_name` dan `nickname` = `display_name`. Data diri lain dilengkapi user di halaman Profil.

**Panduan (US12):** isi statis di kode (`lib/panduan-content.ts`), tanpa tabel, tanpa RLS, tanpa data pengguna. Checklist cara ukur satu sumber untuk panel "Panduan ukur" dan halaman Panduan. Tabel kategori di Panduan memakai `BP_CATEGORY_LABELS` dan diuji terhadap `bpCategory()` supaya tidak berbeda dengan chip.

**Nilai turunan (dihitung di `lib/profile.ts`, tidak disimpan):**
- Umur (tahun) dari `birthDate` dan tanggal hari ini.
- IMT = `weightKg / (heightCm / 100)²`, dibulatkan 1 desimal.
- Label IMT mengacu PNPK hal. 27 dan Tabel 18, sama dengan PERHI Bab 11.1 (ideal 18,5–22,9, obesitas > 25; angka IMT 20–25 di rangkuman Bab IV PNPK tidak dipakai): "Di bawah ideal" (< 18,5), "Ideal" (18,5–22,9), "Di atas ideal" (23–25), "Obesitas" (> 25).
- Tekanan nadi = SYS − DIA, untuk ringkasan PDF dan konteks AI.

---

## 9. API / Integration Surface

**Tabel Supabase (dari Server Components / Server Actions dengan sesi user, RLS berlaku):**

| Operasi | Tabel | Keterangan |
|---------|-------|------------|
| select | readings | Filter `profile_id`, `measured_at` between, order desc |
| insert / update / delete | readings | Validasi zod di server + check constraint DB |
| select / insert / update / delete | profiles | Minimal 1 profil per akun (tolak hapus profil terakhir) |
| select / insert / update / delete | reminders | |
| upsert / delete | push_subscriptions | Upsert by `endpoint` |
| select | ai_insights | Ambil terbaru per profil |

**Server Actions:**

| Action | Description | Auth | Response Shape |
|--------|-------------|------|----------------|
| `signIn(username, password)` | Map ke email sintetis, `signInWithPassword`, tolak jika `is_active=false` | Tidak | `{ ok: true } \| { error: string }` |
| `signOut()` | | Ya | `void` |
| `changePassword(current, next)` | Verifikasi password lama, update, set `must_change_password=false` | Ya | `{ ok } \| { error }` |
| `createReading(input)` / `updateReading(id, input)` / `deleteReading(id)` | | Ya | `Reading` / `{ ok }` |
| `adminCreateUser({ username, displayName, tempPassword })` | `auth.admin.createUser` dengan `email_confirm: true` + insert `app_users` | Admin | `{ ok } \| { error }` |
| `adminResetPassword(userId, tempPassword)` | `auth.admin.updateUserById` + `must_change_password=true` | Admin | `{ ok } \| { error }` |
| `adminSetActive(userId, active)` | Set `is_active` + `ban_duration` di Supabase Auth | Admin | `{ ok } \| { error }` |

**Route Handlers:**

| Method | Path | Description | Auth Required | Response Shape |
|--------|------|-------------|---------------|----------------|
| POST | /api/ai/insight | Body `{ profileId, from, to }`. Ambil readings, kirim ke Gemini, simpan ke `ai_insights` | Ya (sesi) | `AiInsight` |
| POST | /api/push/subscribe | Body `PushSubscriptionJSON`. Upsert subscription | Ya (sesi) | `{ ok: true }` |
| DELETE | /api/push/subscribe | Body `{ endpoint }` | Ya (sesi) | `{ ok: true }` |
| POST | /api/cron/reminders | Dipanggil pg_cron tiap menit. Kirim push untuk pengingat yang jatuh tempo | Header `Authorization: Bearer CRON_SECRET` | `{ sent: number, removed: number }` |

**Logika `/api/cron/reminders`:**
1. Pakai Supabase secret key (bypass RLS), hanya di server.
2. Pilih pengingat dengan `enabled = true`, hari lokal ada di `days_of_week`, `time_local` ≤ jam lokal sekarang dan > jam lokal sekarang − 10 menit, dan `last_sent_date` ≠ tanggal lokal hari ini.
3. Kirim `web-push` ke semua `push_subscriptions` milik owner. Payload: `{ title: "Waktunya cek tensi", body: "<label> · <nama panggilan>", url: "/catat?p=<profileId>" }`.
4. Set `last_sent_date` ke tanggal lokal hari ini.
5. Hapus subscription yang membalas HTTP 404 atau 410.

**Rate limit AI:** maks 5 analisis per profil per hari (hitung dari `ai_insights.created_at`). Balas HTTP 429 dengan pesan Indonesia jika lewat.

**External integrations:**
- **Supabase** (`@supabase/supabase-js`, `@supabase/ssr`): Auth, Postgres, RLS. Sign-up publik dimatikan.
- **Supabase pg_cron + pg_net**: job tiap menit `net.http_post` ke `https://<app>/api/cron/reminders`. `CRON_SECRET` disimpan di Supabase Vault.
- **Google Gemini API** (`@google/genai`), hanya di server:
  - Model dari env `GEMINI_MODEL`. Pilih model Flash yang tersedia di free tier saat build (cek AI Studio). Jangan hardcode.
  - Structured output: `responseMimeType: "application/json"` + `responseSchema` sesuai `AiInsightContent`.
  - Input yang dikirim: `{ umur, jenisKelamin, tinggiCm, beratKg, imt }` (field kosong dikirim `null`), plus daftar `{ measuredAt lokal, sys, dia, pulse, irregularHeartbeat }`. Tanpa nama lengkap, nama panggilan, tanggal lahir persis, username, atau catatan bebas.
  - Jika data diri kosong, `keterbatasanData` wajib menyebut field yang tidak tersedia.
  - Input juga berisi ringkasan terhitung: rerata HBPM pagi/malam/gabungan + status cukup data, rerata nadi, rerata tekanan nadi, jumlah sesi.
  - System instruction (grounding PNPK Hipertensi Dewasa 2026, dilengkapi PERHI 2021):
    - Jawab dalam Bahasa Indonesia sederhana. Jangan mendiagnosis. Jangan menyebut nama obat, golongan obat, atau dosis.
    - Nilai tensi rumah dengan batas rerata HBPM 135/85, bukan 140/90. Rerata 120/70 sampai < 135/85 disebut "di atas normal", bukan hipertensi.
    - Saran gaya hidup hanya dari PNPK Bab III D.1–3 dan PERHI Bab 11.1: garam < 5 g/hari (≤ 1 sendok teh), pola makan DASH, IMT ideal 18,5–22,9, olahraga aerobik sedang 30–60 menit 5–7 hari/minggu, berhenti merokok, batasi alkohol.
    - Untuk umur ≥ 80 tahun, jangan mendorong diet garam sangat ketat atau penurunan berat badan (PNPK hal. 60).
    - Boleh menyebut bahwa beberapa obat bebas dan suplemen (obat flu, obat antinyeri, licorice) dapat menaikkan TD, lalu menyarankan bertanya ke dokter atau apoteker. Tanpa nama obat dan tanpa saran menghentikan obat (InaSH 2024 hal. 18–19).
    - Boleh menyebut pola: pagi lebih tinggi dari malam, nadi istirahat rata-rata > 80/menit, tekanan nadi > 60 mmHg pada usia lanjut.
    - Target pengobatan (< 140/90; jika dapat ditoleransi 130/80 atau lebih rendah; usia ≥ 65 tahun TDS 130–139) hanya boleh disebut sebagai "target umum, target pribadi ditentukan dokter" (PNPK Tabel 14–15).
    - "Kapan ke dokter" wajib menyarankan konsultasi bila: rerata HBPM ≥ 135/85; usia < 40 dengan nilai derajat 2; kenaikan mendadak dibanding riwayat; TD tinggi di 3 bulan berturut-turut; ada nilai ≥ 180/110.
- **Web Push** (`web-push`, kunci VAPID): kirim notifikasi dari route cron.
- **Service worker** (`public/sw.js`, manual tanpa library): event `push`, `notificationclick` (buka `url`), cache app shell + halaman `/offline`.

**Env vars:**
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `USERNAME_EMAIL_DOMAIN`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`.

---

## 10. State Management Map

| State | Location | Persistence | Notes |
|-------|----------|-------------|-------|
| Sesi auth | Cookie (`@supabase/ssr`) | Persistent | Di-refresh di `proxy.ts` (pengganti middleware di Next 16) |
| Profil aktif | URL `?p=<id>` + cookie `last_profile` | Persistent | URL agar bisa dibagikan antar tab, cookie untuk default saat buka app |
| Rentang grafik/riwayat | URL `?range=30` atau `?from=&to=` | None | Bisa di-bookmark, Server Component bisa baca |
| Data readings, profiles, reminders | Server (Supabase), di-render Server Component | Persistent | `revalidatePath` setelah mutasi |
| Isian form | Local UI (react-hook-form) | None | Tidak hilang saat simpan gagal |
| Analisis AI terakhir | Server (`ai_insights`) | Persistent | Hemat kuota Gemini, tampil tanpa panggil ulang |
| Tema | localStorage (`next-themes`) | Persistent | Default ikut sistem |
| Izin notifikasi + subscription | Browser (Notification API, PushManager) + tabel `push_subscriptions` | Persistent | Satu subscription per device |
| Status online | Local UI (`navigator.onLine` + event) | None | Menampilkan OfflineBanner |
| Bagian Panduan yang dibuka | URL hash (`#kategori`) + atribut `open` pada `<details>` | None | Tautan "Pelajari" membuka dan menggulir ke bagian itu. Tanpa JavaScript, halaman tetap terbaca |

---

## 11. Tech Stack Recommendation

Versi diverifikasi per November 2026. Jalankan `npm show <pkg> version` saat scaffold untuk patch terbaru.

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Runtime | Node.js 26 LTS | Active LTS sejak Oktober 2026. Jika Vercel belum menawarkan 26.x di Project Settings, pakai 24.x (Maintenance LTS) |
| Frontend | Next.js 16.3.x (App Router, Turbopack), React 19.x, TypeScript | Server Components + Server Actions cocok dengan Supabase SSR, deploy native di Vercel |
| Styling | Tailwind CSS v4 + shadcn/ui | Komponen aksesibel (Radix) yang kodenya milik kita, mudah disesuaikan ke identitas sendiri |
| Backend / BaaS | Supabase (Free) | Auth, Postgres, RLS, pg_cron, pg_net dalam satu layanan gratis |
| Database | Postgres (Supabase) | Check constraint dan RLS menjaga data kesehatan |
| Auth | Supabase Auth, email sintetis dari username | Supabase tidak punya login username native. Admin membuat akun via Admin API |
| Hosting | Vercel Hobby | Free, preview deploy, cocok untuk penggunaan pribadi non-komersial |
| Key libraries | `@supabase/ssr`, `@supabase/supabase-js` | Sesi berbasis cookie untuk App Router |
| | `zod`, `react-hook-form` | Satu skema validasi untuk client dan server |
| | `recharts` (via shadcn chart) | Line chart responsif, sudah terintegrasi dengan tema shadcn |
| | `@react-pdf/renderer` | PDF dibuat di browser, tidak memakan durasi function Vercel |
| | `@google/genai` | SDK resmi Gemini |
| | `web-push` | Kirim Web Push dengan VAPID |
| | `date-fns` + `@date-fns/tz` | Format tanggal Indonesia dan konversi zona waktu |
| | `next-themes` | Tema terang/gelap tanpa flash |
| Testing | Vitest | Unit test logika kategori tensi, statistik, dan jadwal pengingat |

PWA memakai `app/manifest.ts` bawaan Next.js dan `public/sw.js` manual, sesuai panduan PWA resmi Next.js. Tidak perlu library PWA.

---

## 12. Suggested File Structure

```
tensikami/
├── app/
│   ├── manifest.ts
│   ├── layout.tsx
│   ├── offline/page.tsx
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── ganti-password/page.tsx
│   ├── (app)/
│   │   ├── layout.tsx                 # AppShell, ProfileSwitcher, BottomNav
│   │   ├── page.tsx                   # Beranda (dasbor)
│   │   ├── catat/page.tsx
│   │   ├── riwayat/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/edit/page.tsx
│   │   │   └── ekspor/page.tsx
│   │   ├── pengaturan/
│   │   │   ├── page.tsx               # menu Pengaturan
│   │   │   └── pengingat/page.tsx
│   │   ├── profil/page.tsx
│   │   ├── panduan/page.tsx           # statis: cara pakai + ringkasan rujukan klinis (PNPK 2026, PERHI 2021)
│   │   └── admin/page.tsx             # hanya role admin
│   └── api/
│       ├── ai/insight/route.ts
│       ├── push/subscribe/route.ts
│       └── cron/reminders/route.ts
├── components/
│   ├── ui/                            # shadcn
│   ├── readings/ (ReadingForm, ReadingList, LatestReadingCard, BpCategoryChip)
│   ├── dashboard/ (BpChart, StatsSummary, AiInsightCard, RangeTabs)
│   ├── export/ (ExportForm, ReportDocument)
│   ├── reminders/ (ReminderList, ReminderForm, PushPermissionBanner, InstallGuide)
│   ├── profiles/ (ProfileSwitcher, ProfileForm)
│   ├── panduan/ (GuideSection, GuideLink)
│   └── admin/ (AdminUserTable, AdminCreateUserForm, AdminResetPasswordDialog)
├── lib/
│   ├── supabase/ (server.ts, client.ts, admin.ts)   # admin.ts pakai secret key, server-only
│   ├── actions/ (auth.ts, readings.ts, profiles.ts, reminders.ts, admin.ts)
│   ├── bp.ts                          # kategori PNPK 2026 (ESC 2024), sesi, rerata HBPM, statistik
│   ├── bp.test.ts
│   ├── profile.ts                     # umur, IMT
│   ├── profile.test.ts
│   ├── reminders.ts                   # logika "jatuh tempo"
│   ├── reminders.test.ts
│   ├── panduan-content.ts             # isi Panduan + checklist cara ukur (satu sumber)
│   ├── panduan-content.test.ts
│   ├── gemini.ts                      # prompt, schema, panggilan API
│   ├── schemas.ts                     # zod
│   └── types.ts
├── public/
│   ├── sw.js
│   └── icons/                         # placeholder sampai logo disetujui
├── supabase/
│   ├── migrations/0001_init.sql       # tabel, constraint, RLS, trigger, index
│   ├── migrations/0002_cron.sql       # pg_cron + pg_net job
│   └── seed.sql                       # admin pertama
└── proxy.ts                           # refresh sesi, guard route
```

---

## 13. Acceptance Criteria

**US1: Login**
- [ ] Username + password benar membuka Beranda dengan profil default.
- [ ] Username dinormalisasi ke lowercase dan di-trim sebelum login.
- [ ] Kredensial salah menampilkan "Username atau password salah" tanpa menyebut mana yang salah.
- [ ] Akun `is_active=false` ditolak dengan pesan "Akun dinonaktifkan. Hubungi admin."
- [ ] Tidak ada link atau route pendaftaran. Sign-up via API Supabase ditolak.
- [ ] Mengakses route `(app)` tanpa sesi mengarahkan ke `/login?next=<path>`, lalu kembali ke path itu setelah login.

**US2: Catat pengukuran**
- [ ] Field berurutan SYS, DIA, PULSE dengan label "SYS (mmHg)", "DIA (mmHg)", "PULSE (/menit)".
- [ ] Keyboard angka muncul di HP (`inputmode="numeric"`).
- [ ] Waktu ukur default = sekarang (zona akun), bisa diubah, tidak boleh lebih dari 5 menit ke depan.
- [ ] Validasi: SYS 50–299, DIA 30–200, PULSE 30–200, SYS > DIA. Pesan error per field dalam Bahasa Indonesia.
- [ ] Opsi lanjutan (tertutup default): "Manset terpasang benar (ikon OK)", "Detak tidak teratur terdeteksi", "Catatan" maks 500 karakter.
- [ ] Periode terisi otomatis dari jam ukur (03.00–11.59 Pagi, 17.00–02.59 Malam, sisanya Lainnya) dan bisa diubah.
- [ ] Opsi lanjutan juga berisi "Lengan" (Kiri / Kanan) dan kotak centang "Saya minum obat tensi". Jika dicentang, muncul pilihan wajib "Sebelum minum obat" / "Sesudah minum obat". Tidak dicentang berarti `medicationTiming` kosong. Mengganti centang menjadi tidak aktif mengosongkan pilihan.
- [ ] Mengubah pengukuran (Riwayat) menampilkan centang dan pilihan sesuai data tersimpan.
- [ ] Chip kategori (Normal, Meningkat, Hipertensi derajat 1, Hipertensi derajat 2; Section 6) tampil saat SYS dan DIA valid, dengan tooltip "Acuan klasifikasi klinik".
- [ ] Panel "Panduan ukur" terbuka otomatis di 3 kunjungan pertama ke Catat, lalu tertutup default.
- [ ] Toast sukses menyediakan aksi "Catat pengukuran ke-2" yang membawa profil, periode, dan lengan yang sama, dengan waktu +1 menit.
- [ ] Pengukuran ke-2 dengan selisih SYS > 10 mmHg dari pengukuran sebelumnya di sesi yang sama menampilkan saran ukur sekali lagi.
- [ ] Edge case: konfirmasi duplikat ±2 menit tidak muncul saat user datang dari aksi "Catat pengukuran ke-2".
- [ ] Simpan sukses: toast "Tersimpan", redirect ke Beranda, data baru tampil di kartu terakhir.
- [ ] Edge case: ada pengukuran lain di profil yang sama dalam ±2 menit, tampilkan konfirmasi "Sepertinya sudah tercatat. Simpan lagi?".
- [ ] Edge case: nilai ≥ 180 atau ≥ 110 menampilkan peringatan IGD (teks di Section 6) setelah simpan.
- [ ] Error state: gagal jaringan menyimpan isian form dan menampilkan "Gagal menyimpan. Coba lagi."

**US3: Riwayat**
- [ ] Daftar dikelompokkan per tanggal lokal, urut terbaru, 30 hari default.
- [ ] Setiap baris: jam, `SYS/DIA`, PULSE, chip kategori, ikon detak tidak teratur jika true.
- [ ] Ubah membuka form terisi. Simpan memperbarui `updated_at`.
- [ ] Hapus meminta konfirmasi, lalu baris hilang tanpa reload penuh.
- [ ] User tidak bisa membaca atau mengubah reading milik akun lain (uji RLS dengan 2 akun).

**US4: Profil**
- [ ] Akun baru otomatis punya 1 profil dengan nama lengkap dan nama panggilan = nama tampilan.
- [ ] Form profil berisi: Nama lengkap (wajib), Nama panggilan (wajib), Jenis kelamin (Laki-laki / Perempuan), Tanggal lahir, Tinggi badan (cm), Berat badan (kg).
- [ ] Nama panggilan terisi otomatis dari kata pertama nama lengkap jika masih kosong, dan tetap bisa diubah.
- [ ] Validasi: tanggal lahir tidak di masa depan dan ≥ 1900; tinggi 50–250 cm; berat 2–300 kg; boleh 1 desimal (koma atau titik diterima). Pesan error per field dalam Bahasa Indonesia.
- [ ] Tinggi dan berat memakai `inputmode="decimal"` dengan satuan terlihat di samping field.
- [ ] Umur dan IMT tampil read-only di form setelah field terkait terisi.
- [ ] Mengubah berat badan memperbarui `weight_updated_at`. Mengubah field lain tidak.
- [ ] Profil dengan jenis kelamin, tanggal lahir, tinggi, atau berat kosong menampilkan ajakan "Lengkapi data diri agar analisis AI lebih akurat."
- [ ] ProfileSwitcher menampilkan nama panggilan dan mengganti data di Beranda, Riwayat, Catat, dan Ekspor.
- [ ] Profil aktif tetap sama setelah aplikasi ditutup dan dibuka lagi.
- [ ] Hapus profil butuh mengetik nama panggilan profil. Semua pengukurannya ikut terhapus.
- [ ] `lib/profile.ts` punya unit test untuk umur (sebelum dan sesudah hari ulang tahun, 29 Februari) dan IMT (contoh 170 cm, 65 kg = 22,5).
- [ ] Profil terakhir tidak bisa dihapus (tombol nonaktif + alasan).

**US5: Dasbor**
- [ ] Grafik menampilkan SYS dan DIA per pengukuran untuk rentang 7, 30, atau 90 hari. PULSE lewat toggle.
- [ ] Garis acuan 135/85 berlabel "Batas tensi rumah".
- [ ] Tooltip menampilkan tanggal, jam, SYS/DIA, PULSE.
- [ ] Grafik memplot nilai sesi (rerata pengukuran ≤ 10 menit). Tooltip menyebut jumlah pengukuran di sesi itu.
- [ ] Kartu "Rerata tensi rumah" menampilkan rerata pagi, malam, dan gabungan dari field `period`, tanpa data hari pertama di rentang.
- [ ] Kurang dari 3 hari data setelah hari pertama dibuang: kartu menampilkan pesan data belum cukup, bukan angka.
- [ ] Rerata gabungan menampilkan salah satu dari tiga status di Section 6: < 120/70, 120/70 sampai < 135/85, atau ≥ 135/85 ("Di atas batas tensi rumah (135/85). Bawa data ini ke dokter.").
- [ ] `lib/bp.ts` punya unit test status rerata: 119/69 normal, 120/60 dan 110/70 di atas normal, 134/84 di atas normal, 135/70 dan 120/85 di atas batas.
- [ ] Ringkasan menampilkan min, maks, jumlah pengukuran, rerata nadi, rerata tekanan nadi.
- [ ] `lib/bp.ts` punya unit test batas kategori: 119/69 Normal, 120/60 Meningkat, 110/70 Meningkat, 139/89 Meningkat, 140/70 Derajat 1, 135/90 Derajat 1, 160/90 Derajat 2, 150/100 Derajat 2.
- [ ] `lib/bp.ts` punya unit test sesi (jarak 10 menit vs 11 menit), pembuangan hari pertama, dan batas 3 hari.
- [ ] Empty state dan skeleton loading sesuai Section 6.
- [ ] Grafik terbaca di lebar 360px tanpa scroll horizontal.

**US6: Analisis AI**
- [ ] Tombol "Buat analisis AI" nonaktif jika < 5 pengukuran di rentang aktif, dengan jumlah saat ini.
- [ ] Hasil tampil dalam bagian: Ringkasan, Pola, Saran, Kapan ke dokter, Keterbatasan data.
- [ ] Label "Dibuat oleh AI (Gemini). Bukan diagnosis medis. Konsultasikan dengan dokter." selalu tampil di atas hasil dan tidak bisa disembunyikan.
- [ ] Waktu pembuatan dan rentang data tampil ("Dibuat 26 Nov 2026, 19.52 dari 14 pengukuran").
- [ ] Payload ke Gemini berisi umur, jenis kelamin, tinggi, berat, dan IMT jika ada (diverifikasi lewat unit test builder prompt).
- [ ] Payload ke Gemini tidak berisi nama lengkap, nama panggilan, tanggal lahir persis, username, atau catatan (diverifikasi lewat unit test builder prompt).
- [ ] Hasil disimpan dan tampil lagi tanpa memanggil Gemini saat Beranda dibuka ulang.
- [ ] Lebih dari 5 permintaan per profil per hari membalas 429 dan pesan "Batas analisis hari ini tercapai."
- [ ] Respons Gemini yang tidak sesuai schema menampilkan error state, tidak menyimpan apa pun.
- [ ] `GEMINI_API_KEY` tidak ada di bundle client (cek `next build` output dan source di browser).

**US7: Ekspor PDF**
- [ ] Bisa memilih profil dan rentang: 7 hari, 30 hari, 90 hari, atau tanggal dari–sampai.
- [ ] Jumlah pengukuran di rentang tampil sebelum unduh. 0 data menonaktifkan tombol.
- [ ] Blok "Data Pasien" di halaman 1: nama lengkap, jenis kelamin, tanggal lahir + umur, tinggi badan (cm), berat badan (kg) + tanggal berat terakhir diperbarui, IMT.
- [ ] Field data diri yang kosong ditulis "Tidak diisi", tidak disembunyikan, supaya dokter tahu data itu memang tidak ada.
- [ ] Blok "Rerata Tensi Rumah (HBPM)": rerata pagi, malam, gabungan, jumlah hari dan sesi yang dihitung, status terhadap 135/85.
- [ ] Blok HBPM memuat catatan metode: "Dihitung sesuai PNPK Hipertensi Dewasa 2026: rerata ≥ 3 hari, hari pertama tidak dihitung, pagi dan malam dipisah."
- [ ] PDF juga berisi: rentang tanggal, tanggal cetak, ringkasan (min, maks, rerata nadi, rerata tekanan nadi), grafik SYS/DIA, tabel (tanggal, jam, periode, lengan, SYS, DIA, PULSE, kategori, waktu ukur terhadap obat, catatan). Kolom obat berisi "Sebelum obat", "Sesudah obat", atau "-".
- [ ] Kolom kategori diberi keterangan di bawah tabel: "Kategori: klasifikasi TD klinik, PNPK Hipertensi Dewasa 2026 (Tabel 2, ESC 2024)."
- [ ] Footer tiap halaman: nomor halaman dan "Dicatat mandiri oleh pasien menggunakan TensiKami. Bukan hasil pemeriksaan klinik."
- [ ] Analisis AI tidak masuk PDF.
- [ ] Nama file: `tensi-<nama-lengkap-slug>-<YYYYMMDD>-<YYYYMMDD>.pdf`.
- [ ] 180 pengukuran menghasilkan PDF ≤ 5 detik di Android kelas menengah, tanpa freeze UI lebih dari 1 detik (render di Web Worker atau dengan indikator progres).
- [ ] Huruf dan angka terbaca saat dicetak hitam-putih (kategori tetap berupa teks).

**US8: Pengingat**
- [ ] Halaman Pengingat dibuka dari menu Pengaturan di `/pengaturan/pengingat`; tidak ada item bottom nav Pengingat.
- [ ] Bisa membuat lebih dari 1 pengingat dengan label, jam (HH:mm), hari dalam seminggu, dan profil opsional.
- [ ] Toggle aktif/nonaktif tersimpan langsung.
- [ ] "Aktifkan notifikasi" meminta izin hanya setelah user menekan tombol (bukan saat halaman dibuka).
- [ ] Notifikasi tiba di HP ≤ 2 menit dari jam yang diatur saat aplikasi tertutup (uji di Android Chrome dan iOS PWA terpasang).
- [ ] Tap notifikasi membuka Catat dengan profil yang sesuai.
- [ ] Satu pengingat tidak terkirim lebih dari sekali di hari lokal yang sama.
- [ ] Cron route tanpa `CRON_SECRET` yang benar membalas 401.
- [ ] Subscription yang dibalas 404/410 dihapus otomatis.
- [ ] Izin ditolak: tampilkan panduan mengaktifkan dari pengaturan browser.
- [ ] `lib/reminders.ts` punya unit test untuk jendela 10 menit, pergantian hari, dan filter hari.

**US9: Install PWA**
- [ ] Manifest valid: nama, `short_name`, ikon 192 dan 512 (termasuk maskable), `display: standalone`, `start_url: /`, `lang: id`.
- [ ] Lighthouse PWA installability lolos (hasil diukur, bukan diasumsikan).
- [ ] iOS Safari non-standalone menampilkan InstallGuide di halaman Pengingat (`/pengaturan/pengingat`).
- [ ] Offline: membuka app menampilkan app shell atau halaman `/offline`, bukan error browser.

**US10: Ganti password**
- [ ] Akun dengan `must_change_password=true` diarahkan ke `/ganti-password` sebelum halaman lain.
- [ ] Password baru minimal 8 karakter, berbeda dari password lama, konfirmasi harus sama.
- [ ] Setelah sukses, flag di-reset dan user masuk ke Beranda.

**US11: Admin**
- [ ] Halaman `/admin` hanya bisa dibuka role admin. User biasa mendapat 404.
- [ ] Buat akun: username unik (`^[a-z0-9_]{3,20}$`), nama tampilan, password sementara ≥ 8 karakter. Username duplikat menampilkan error.
- [ ] Reset password mengatur password sementara baru dan `must_change_password=true`.
- [ ] Nonaktifkan akun langsung memblokir login berikutnya. Sesi aktif ditolak paling lambat saat refresh token.
- [ ] Admin tidak bisa melihat profil atau pengukuran akun lain.
- [ ] Admin tidak bisa menonaktifkan dirinya sendiri.
- [ ] `SUPABASE_SECRET_KEY` hanya dipakai di `lib/supabase/admin.ts` dengan `import 'server-only'`.

**US12: Panduan**
- [ ] Bottom nav punya item "Panduan" ke `/panduan`. Bottom nav tetap 5 item: Beranda, Riwayat, Catat, Panduan, Pengaturan.
- [ ] `/panduan` tanpa sesi mengarahkan ke `/login?next=/panduan`.
- [ ] Halaman punya dua bagian bernama "Cara pakai TensiKami" dan "Rujukan klinis", dengan daftar isi yang menautkan ke setiap topik di Section 6.
- [ ] Setiap topik bisa dilipat, punya `id` anchor, dan terbuka otomatis jika URL berisi hash topik itu (`/panduan#kategori`).
- [ ] Topik "Kategori tekanan darah" menampilkan tabel kategori Section 6 dengan nama kategori dari `BP_CATEGORY_LABELS`. Unit test memastikan contoh nilai tiap baris tabel menghasilkan kategori yang sama lewat `bpCategory()`.
- [ ] Topik "Tensi rumah 135/85" menyebut batas 135/85, pagi dan malam dipisah, hari pertama dibuang, minimal 3 hari, dianjurkan 7 hari, dan memakai teks status yang sama dengan kartu "Rerata tensi rumah".
- [ ] Checklist "Cara ukur yang benar" dan panel "Panduan ukur" di Catat membaca satu sumber data yang sama (tidak ada dua salinan teks).
- [ ] Setiap topik di bagian Rujukan klinis menulis sumber: nama dokumen, bab atau tabel, dan halaman (contoh "PNPK Hipertensi Dewasa 2026, Tabel 10, hal. 22").
- [ ] Panduan tidak menyebut nama atau golongan obat tertentu, tidak memuat angka dosis (mg), dan tidak menulis "Anda hipertensi". Kata umum "obat" boleh ("sebelum minum obat", "obat dan dosis tidak dibahas"). Uji: unit test mencocokkan seluruh isi `lib/panduan-content.ts` terhadap daftar nama dan golongan obat, pola dosis, dan frasa terlarang.
- [ ] Penutup halaman memuat "TensiKami adalah alat bantu mencatat, bukan alat diagnosis. Keputusan pengobatan ada di dokter."
- [ ] Tautan "Pelajari" ada di popover BpCategoryChip, kartu "Rerata tensi rumah", dan panel "Panduan ukur", masing-masing ke anchor yang benar.
- [ ] Halaman terbaca di lebar 360px tanpa scroll horizontal (tabel kategori tidak melebar), teks dasar ≥ 17px, 0 pelanggaran axe di kedua tema.
- [ ] Tanpa JavaScript halaman tetap terbaca (`<details>` native, tanpa state client untuk isi).
- [ ] Isi bagian Rujukan klinis ditinjau 1 dokter sebelum rilis (Section 15 sign-off).

**CR 2026-12-05: Pengaturan dan Panduan**
- [ ] `/pengaturan` menggantikan `/akun`; permintaan ke `/akun` dialihkan permanen ke `/pengaturan`, dan membuka `/pengaturan` tanpa sesi kembali ke `/pengaturan` setelah login.
- [ ] `/pengaturan/pengingat` menggantikan `/pengingat`; permintaan ke `/pengingat` dialihkan permanen ke `/pengaturan/pengingat`.
- [ ] Bottom nav dan side rail berisi 5 item yang sama: Beranda, Riwayat, Catat, Panduan, Pengaturan. Item Pengaturan tetap aktif saat halaman Pengingat dibuka.
- [ ] Halaman Pengaturan berisi menu Pengingat, Profil, Admin (hanya admin), ganti password, tema, dan keluar. Tidak ada tautan "Panduan" di Pengaturan karena Panduan sudah menjadi item nav.

---

## 14. Open Questions & Risks

- **Q:** Logo dan ikon aplikasi: bentuk, warna, konsep? Sampai disetujui, pakai wordmark teks dan ikon placeholder. *Owner: Design / Owner*
- **Resolved (2026-11-27):** Nama final aplikasi: TensiKami. *Owner: Owner*
- **Q:** Apakah chip kategori (klasifikasi klinik) tetap ditampilkan per pengukuran rumah, atau cukup status rerata HBPM? Konfirmasi dengan 1 dokter. *Owner: Owner*
- **Q:** Interpretasi "hari pertama diabaikan" untuk pencatatan terus-menerus: aplikasi membuang hari pertama di setiap rentang ringkasan. Konfirmasi dengan dokter. *Owner: Owner*
- **Resolved (2026-11-29):** Acuan lebih baru dari PERHI 2021 sudah ada: PNPK Hipertensi Dewasa 2026 (KMK 303/2026). PNPK menjadi acuan utama, PERHI 2021 pelengkap. *Owner: Owner*
- **Resolved (2026-11-29):** Klasifikasi kategori memakai opsi C1-c: Normal < 120/70, Meningkat 120/70–139/89 (ESC 2024, PNPK Tabel 2), Hipertensi derajat 1 dan 2 (PNPK hal. 28–29). Menggantikan Tabel 1 PERHI 2021 (Normal < 130/85, Normal-tinggi). Pertanyaan lama soal ">160" di ekstraksi teks PERHI tidak relevan lagi. *Owner: Owner*
- **Resolved (2026-11-29):** Ambang rerata HBPM 135/85 dikonfirmasi PNPK Tabel 10 (hal. 22). Angka 130/80 di InaSH 2024 adalah ambang ABPM 24 jam. *Owner: Owner*
- **Resolved (2026-11-29):** Ukur pagi sebelum atau sesudah minum obat? PERHI 2021: sesudah. PNPK 2026 (hal. 21): sebelum. Keputusan owner: tidak semua pengguna minum obat, jadi aplikasi tidak menentukan urutan. Form Catat punya kotak centang "Saya minum obat tensi" dengan pilihan Sebelum / Sesudah, dan Panduan menyebut kedua acuan. Menggantikan field `medicationTaken`. *Owner: Owner*
- **Resolved (2026-11-29):** Batas DIA 70 untuk "Meningkat" (nilai seperti 115/75 tidak lagi "Normal") disetujui owner sesuai referensi PNPK Tabel 2. Chip per pengukuran memakai batas ini. Dokter tetap meninjau teks penjelasan di Panduan. *Owner: Owner*
- **Resolved (2026-12-05):** Navigasi berubah: tab Akun menjadi Pengaturan (`/pengaturan`), Pengingat pindah ke menu Pengaturan (`/pengaturan/pengingat`), dan tab Pengingat menjadi Panduan (`/panduan`). Bottom nav tetap 5 item. *Owner: Owner*
- **Q:** Apakah ringkasan Rujukan klinis di Panduan (bahasa awam, per topik di Section 6) tepat dan aman menurut dokter? Terutama kalimat tentang kategori "Meningkat", batas 135/85, "hari pertama dibuang", dan kapan ke dokter. *Owner: Owner + 1 dokter*
- **Risk:** Ringkasan awam bisa salah tafsir atau tertinggal dari revisi pedoman, dan pengguna menganggapnya diagnosis. *Mitigation: kutip sumber, tabel, dan halaman di tiap topik, isi dibatasi ke bagian A dari tiga file referensi, larangan kata obat dan "Anda hipertensi" diuji otomatis, tinjauan dokter sebelum rilis. Jika Kemenkes atau PERHI merilis pedoman baru, perbarui file referensi, `lib/bp.ts`, dan `lib/panduan-content.ts` bersama PRD.*
- **Risk:** PNPK 2026 tidak konsisten di dalamnya: Tabel 1 menyebut "optimal, normal, normal-tinggi, derajat 1–3" (ESC/ESH 2018), Tabel 2 memakai ESC 2024, dan rangkuman Bab IV memakai IMT 20–25. *Mitigation: aturan pemakaian tiap angka dicatat di [referensi-pnpk-hipertensi-2026.md](../referensi-pnpk-hipertensi-2026.md) bagian C.*
- **Risk:** Gemini free tier dapat memakai konten untuk meningkatkan produk Google, dan data tensi termasuk data kesehatan sensitif. *Mitigation: kirim data minimum tanpa identitas, tampilkan persetujuan sekali sebelum analisis pertama, sediakan opsi mematikan fitur AI per akun.*
- **Risk:** Supabase Free mem-pause project setelah 7 hari tidak aktif, sehingga pengingat berhenti. *Mitigation: pemakaian harian dan cron tiap menit yang query DB lewat API diharapkan cukup sebagai aktivitas. Pantau di minggu pertama. Jika ter-pause, restore manual dari dashboard.*
- **Risk:** Push di iOS hanya berjalan jika PWA sudah ditambahkan ke Layar Utama, dan bisa tertunda karena mode hemat daya. *Mitigation: InstallGuide di halaman Pengingat dalam menu Pengaturan, uji di perangkat nyata.*
- **Risk:** Kuota Gemini free tier per project bisa berubah tanpa pemberitahuan. *Mitigation: model dari env var, cache hasil, rate limit 5/hari/profil, error state yang jelas.*
- **Risk:** Tanpa email, lupa password bergantung pada admin. *Mitigation: diterima karena aplikasi untuk keluarga. Dokumentasikan cara reset admin pertama via SQL di README.*
- **Tradeoff:** Input offline tidak didukung di MVP untuk menghindari konflik sinkronisasi. Pengukuran di rumah hampir selalu online.
- **Tradeoff:** Pengingat memakai pg_cron + route Vercel, bukan Vercel Cron, karena Vercel Hobby hanya mengizinkan cron 1x/hari.

---

## 15. Rollout & Next Steps

**MVP scope:**
- Includes: US1–US12.
- Excludes: input offline, berbagi profil antar akun, OCR foto layar OMRON, multi-bahasa.

**Phase 2+ ideas:**
- Scan foto layar OMRON dengan Gemini vision untuk isi form otomatis (user tetap konfirmasi angka).
- Antrean input offline dengan sinkron otomatis.
- Berbagi profil read-only ke akun lain (misalnya anak memantau orang tua).
- Target tensi pribadi dari dokter per profil, tampil sebagai garis di grafik.
- Pengingat kalibrasi alat tiap 12 bulan (PNPK dan PERHI: 6–12 bulan).
- Pengingat "minggu pemantauan" 7 hari setiap 3 bulan (InaSH 2024 hal. 8).
- Saran kontrol otomatis jika rerata HBPM ≥ 135/85 di 3 bulan berturut-turut (PNPK hal. 86).
- Penanda "sedang hamil" di profil dengan ambang gawat darurat > 170/110 (PNPK hal. 53–54). Butuh persetujuan dokter.
- Ekspor CSV.
- Riwayat berat badan per tanggal (MVP hanya menyimpan berat terakhir + tanggal pembaruannya).

**Sign-off needed from:**
- [ ] Owner produk (nama, logo, field tambahan)
- [ ] Engineering (RLS, cron, push)
- [ ] Design (Design Read dan dial di Section 6)
- [ ] 1 dokter (isi dan format PDF, isi bagian Rujukan klinis di Panduan, kategori "Meningkat")

**Next steps:**
1. Putuskan nama dan logo: *Owner: owner produk*
2. Buat project Supabase Free + Vercel Hobby, aktifkan pg_cron dan pg_net, matikan sign-up publik: *Owner: Eng*
3. Scaffold Next.js 16 + migrasi `0001_init.sql` (tabel, RLS, trigger) + seed admin: *Owner: Eng*
4. Bangun US1–US5 (login, catat, riwayat, profil, dasbor), lalu US7 (PDF), lalu US8–US9 (pengingat, PWA), lalu US6 (AI), lalu US10–US11 (akun, admin), lalu US12 (Panduan, setelah semua fitur yang dijelaskannya ada): *Owner: Eng*
5. Uji notifikasi di 1 HP Android dan 1 iPhone nyata selama 3 hari: *Owner: Eng / Owner*
6. Tunjukkan contoh PDF dan teks Panduan bagian Rujukan klinis ke dokter, lalu revisi: *Owner: Owner*

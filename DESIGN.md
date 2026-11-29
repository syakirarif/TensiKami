# DESIGN.md: TensiKami

Status: **DRAFT, menunggu persetujuan owner** (T0.12). Sumber: PRD §6 Design Read dan Design Direction, rencana 5.3 dan 5.4. File ini adalah data arah desain untuk semua task UI; agent membacanya sebelum membangun UI, lalu memakai `antislop` sebagai filter.

Dial: ENERGY 1 / RHYTHM 1 / MOTION 1

## 1. Design Read

Reading this as: utilitas kesehatan pribadi untuk keluarga Indonesia (termasuk lansia), dengan bahasa visual tenang dan klinis tapi hangat, dial ENERGY 1 / RHYTHM 1 / MOTION 1.

- ENERGY 1: app dibuka saat tubuh sedang diukur. Tenang lebih penting dari mencolok.
- RHYTHM 1: semua layar memakai struktur kartu dan form yang sama. Keseragaman ini disengaja supaya pengguna lansia cukup belajar satu pola.
- MOTION 1: hanya transisi state dan hover. Tanpa animasi dekoratif.
- Mental model: buku catatan tensi yang meniru urutan layar alat OMRON (SYS, DIA, PULSE dari atas ke bawah).

## 2. Identity motif

Angka tensi besar dengan angka tabular, format seperti layar alat:

```text
120/80
64 bpm
```

- SYS dan DIA: ukuran `bp-reading`, bobot 700, warna `text`. Garis miring `/` bobot 400, warna `text-muted`.
- Baris nadi: ukuran `bp-pulse`, angka bobot 600 warna `text`, satuan "bpm" bobot 400 warna `text-muted`.
- Selalu `font-variant-numeric: tabular-nums`, supaya angka tidak bergeser saat berubah dan kolom riwayat rata.
- Dipakai di LatestReadingCard, ReadingList, dan PDF. Tidak dipakai sebagai hiasan di tempat lain.
- Alasan: angka adalah isi utama app; meniru layar alat membuat pengguna langsung mengenali dan menyalin angka tanpa berpikir.

## 3. Tipografi

**Typeface:** Plus Jakarta Sans lewat `next/font/google` (web) dan file TTF resmi Tokotype, lisensi SIL OFL 1.1 (PDF). Bobot yang dipakai hanya 400, 600, 700.

Alasan (PRD §6): dirancang untuk identitas Jakarta, terbaca baik di ukuran besar, dan punya angka tabular untuk angka tensi. Fitur `tnum` diverifikasi di T0.13; jika tidak ada, T0.13 berhenti dan bertanya ke owner.

Ukuran dasar 17px (`1.0625rem` di `body`). `font-size` di `:root`/`html` tidak diubah, jadi pengaturan ukuran teks browser tetap berlaku.

| Token         | Ukuran           | Bobot | Line-height | Dipakai untuk                                                      |
| ------------- | ---------------- | ----- | ----------- | ------------------------------------------------------------------ |
| `caption`     | 0.9375rem (15px) | 400   | 1.45        | Hint field, waktu relatif, keterangan. Ukuran teks terkecil di app |
| `body`        | 1.0625rem (17px) | 400   | 1.55        | Teks dasar, label field, isi daftar                                |
| `body-strong` | 1.0625rem (17px) | 600   | 1.55        | Label tombol, nama profil, teks chip                               |
| `title`       | 1.1875rem (19px) | 600   | 1.35        | Judul kartu                                                        |
| `h2`          | 1.375rem (22px)  | 700   | 1.3         | Judul bagian di halaman                                            |
| `h1`          | 1.625rem (26px)  | 700   | 1.25        | Judul halaman, satu per halaman                                    |
| `bp-input`    | 2rem (32px)      | 600   | 1.2         | Field angka SYS, DIA, PULSE di Catat                               |
| `bp-pulse`    | 1.25rem (20px)   | 600   | 1.3         | Baris nadi di motif                                                |
| `bp-reading`  | 3rem (48px)      | 700   | 1.05        | Angka SYS/DIA di motif                                             |

Aturan:

- Kontrol form: `font-size: max(1rem, 1em)` supaya iOS tidak zoom saat fokus.
- Tanpa label huruf kapital dengan tracking lebar, tanpa font monospace.
- Angka desimal ditulis dengan koma (22,5).

## 4. Warna

Palet inti: 1 netral hangat (latar dan permukaan) dan 1 teal tua (aksi utama). Ditambah warna semantik: 4 kategori tensi (bagian 5) dan 1 warna error untuk pesan form. Netral tidak dihitung sebagai warna inti (R-29).

Satu aksen yang disengaja: item **Catat** di tengah bottom nav adalah satu-satunya item nav berisi blok teal penuh. Teal di tempat lain hanya untuk tombol utama, tautan, dan state terpilih.

Tema ikut sistem dan bisa diganti di halaman Akun (Sistem / Terang / Gelap). Tidak ada alasan produk untuk memaksa satu tema (R-21); kedua tema wajib lolos AA.

| Token           | Terang    | Gelap     | Peran                                               | Alasan                                                                                                     |
| --------------- | --------- | --------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `bg`            | `#F6F3EE` | `#171513` | Latar halaman                                       | Netral hangat: terasa seperti kertas buku catatan, tidak dingin seperti putih klinik                       |
| `surface`       | `#FFFFFF` | `#221F1B` | Kartu, form, dialog, bottom nav                     | Sedikit lebih terang dari latar, memisahkan kartu tanpa bayangan                                           |
| `text`          | `#23201C` | `#F3EEE7` | Teks utama, angka tensi                             | Hampir hitam yang hangat, kontras tinggi untuk lansia                                                      |
| `text-muted`    | `#5C554C` | `#B9B0A4` | Hint, waktu, satuan, garis miring motif             | Tetap di atas 6:1, tidak pernah abu-abu pucat                                                              |
| `border-strong` | `#857C70` | `#8E8477` | Border input, radio, switch, tombol sekunder        | Batas kontrol lolos 3:1 (WCAG 1.4.11)                                                                      |
| `divider`       | `#E4DED4` | `#3A352F` | Garis pemisah dekoratif antar baris                 | Dekoratif, bukan batas kontrol, jadi tidak wajib 3:1. Tidak boleh dipakai sebagai satu-satunya batas field |
| `primary`       | `#0B5D59` | `#5BC2B8` | Tombol utama, tautan, state terpilih, wordmark      | Teal tua sesuai PRD: tenang, klinis, tidak bertabrakan dengan warna kategori                               |
| `primary-hover` | `#084744` | `#7FD3CA` | Hover dan tekan tombol utama                        | Terang: lebih gelap; gelap: lebih terang. Perbedaan terlihat tanpa animasi                                 |
| `on-primary`    | `#FFFFFF` | `#0A2220` | Teks dan ikon di atas `primary`                     | Lolos 7:1 di kedua state                                                                                   |
| `focus`         | `#0B5D59` | `#7FD3CA` | Ring fokus                                          | Satu warna identitas; lolos 3:1 terhadap `bg` dan `surface`                                                |
| `error`         | `#A52A1F` | `#FF8A80` | Pesan error field dan "Gagal menyimpan. Coba lagi." | Merah bata, beda dari merah kategori; selalu berupa teks                                                   |

Kontras setiap pasangan ada di bagian 12.

## 5. Kategori tensi

Empat kategori PNPK Hipertensi Dewasa 2026 (D31: Tabel 2 ESC 2024 untuk Normal dan Meningkat, hal. 28 sampai 29 untuk derajat), dipakai di chip, titik grafik, dan tabel PDF. Warna ini semantik (seperti skala status), bukan dekorasi.

| Token           | Label                | Terang (fill) | Gelap (fill) | Teks di atas fill                 |
| --------------- | -------------------- | ------------- | ------------ | --------------------------------- |
| `cat-normal`    | Normal               | `#2D7A47`     | `#5DBB7C`    | Terang `#FFFFFF`, gelap `#161310` |
| `cat-meningkat` | Meningkat            | `#8A6400`     | `#E0B53E`    | Terang `#FFFFFF`, gelap `#161310` |
| `cat-derajat-1` | Hipertensi derajat 1 | `#C2410C`     | `#F08C52`    | Terang `#FFFFFF`, gelap `#161310` |
| `cat-derajat-2` | Hipertensi derajat 2 | `#9F1239`     | `#F27CA0`    | Terang `#FFFFFF`, gelap `#161310` |

Aturan:

- Kategori **tidak pernah** ditunjukkan hanya dengan warna. Chip selalu berisi label teks lengkap; tabel PDF menulis kategori sebagai teks supaya terbaca saat dicetak hitam-putih.
- Urutan hijau, kuning tua, oranye, merah tua mengikuti kebiasaan bagan tensi di klinik, jadi pengguna mengenali arah "makin berat".
- Fill lolos 3:1 terhadap `bg` dan `surface` di kedua tema (chip interaktif dan titik grafik), teks di atas fill lolos 4.5:1.
- Batas yang diketahui: validator dataviz (`validate_palette.js`) mengukur Meningkat dan Derajat 1 hampir sama untuk deuteranopia (ΔE 3,3 terang; 5,9 gelap) dan jarak normal-vision terdekat 12,3 (terang) dan 10,9 (gelap), di bawah target 15. Empat hue di rentang terang yang sama dengan syarat kontras tidak bisa dipisah lebih jauh. Karena itu label teks wajib di chip, dan di grafik (T4.3) titik kategori wajib punya penanda kedua (tooltip berlabel + tabel Riwayat; bentuk penanda per kategori diputuskan di T4.3 dengan `dataviz`).
- Chip berbentuk pil (`radius-full`) dengan ikon Phosphor `Info` kecil di kanan; tap atau Enter membuka Popover berisi "Acuan klasifikasi klinik PNPK Hipertensi 2026. Satu kali ukur bukan diagnosis." (D14). Untuk Meningkat, popover juga memuat "Tekanan darah di atas normal, belum termasuk hipertensi. Terus pantau dan jaga pola hidup." (PRD §6).

## 6. Spasi dan layout

Skala 4px: `4, 8, 12, 16, 20, 24, 32, 48` (px).

| Pemakaian                    | Nilai                                                    | Alasan                                           |
| ---------------------------- | -------------------------------------------------------- | ------------------------------------------------ |
| Gutter halaman               | 16px di < 640px, 24px di ≥ 640px                         | Lebar baca maksimal di HP 360px                  |
| Padding kartu                | 16px di < 640px, 20px di ≥ 640px                         | Ruang cukup untuk angka besar                    |
| Jarak antar kartu dan bagian | 24px                                                     | Whitespace sebagai pemisah, bukan garis          |
| Jarak antar field form       | 20px                                                     | Label, field, dan hint terbaca sebagai satu grup |
| Jarak label ke field         | 8px                                                      |                                                  |
| Lebar konten maksimal        | 40rem untuk form dan daftar; 64rem untuk Beranda desktop | Baris tidak terlalu panjang untuk dibaca         |

- Mobile: satu kolom, bottom nav 5 item dengan label teks di bawah ikon, tinggi item ≥ 56px. Desktop (≥ 1024px): side rail kiri dengan item yang sama.
- Tap target ≥ 48px untuk semua kontrol; input 52px saat `pointer: coarse`.
- Reflow di 320px tanpa scroll horizontal.

## 7. Radius, garis, bayangan

| Token         | Nilai  | Dipakai untuk                                |
| ------------- | ------ | -------------------------------------------- |
| `radius-md`   | 10px   | Tombol, input, radio berbentuk kartu         |
| `radius-lg`   | 14px   | Kartu                                        |
| `radius-xl`   | 18px   | Dialog                                       |
| `radius-full` | 9999px | Hanya chip kategori dan chip ProfileSwitcher |

- Tidak semua elemen berbentuk pil: hanya dua jenis chip, supaya chip terbaca sebagai "label", bukan tombol biasa.
- Border kontrol 1.5px `border-strong`. Kartu: tanpa border, dipisahkan oleh `surface` di atas `bg`; di tema gelap kartu diberi border 1px `divider` supaya tepinya tetap terlihat.
- Bayangan hanya untuk dialog (`0 12px 32px rgb(0 0 0 / 0.18)`), karena dialog satu-satunya lapisan di atas halaman. Kartu dan tombol rata.
- Tanpa glassmorphism, glow, gradient, atau pola latar.

## 8. Fokus dan state interaksi

- Fokus: `outline: 3px solid var(--focus); outline-offset: 2px` lewat `:focus-visible` di semua kontrol. Tidak pernah `outline: none` tanpa pengganti.
- `cursor: pointer` di base layer untuk semua kontrol aktif, `cursor: not-allowed` untuk yang nonaktif.
- Hover tombol utama: `primary-hover`. Tekan (`:active`): `primary-hover` + inset 1px. Tombol sekunder: border `border-strong`, teks `text`, hover latar `bg`.
- Nonaktif: atribut `disabled`, teks `text-muted`, latar `bg`, border putus-putus `border-strong`, ditambah teks alasan di dekatnya bila PRD memberikannya (contoh: "Tidak ada data di rentang ini."). Bentuk berbeda, bukan hanya warna.
- State terpilih (radio Periode, Lengan, Tema): border 2px `primary` + ikon centang, bukan hanya warna.
- Error field: teks `error` di bawah field lewat `aria-describedby`, ikon Phosphor `WarningCircle`, border field 2px `error`.

## 9. Gerak

- Hanya transisi `background-color`, `border-color`, `color`, `opacity` ≤ 150ms, `ease-out`, di dalam `@media (prefers-reduced-motion: no-preference)`.
- Skeleton loading statis (tanpa shimmer atau pulse), dengan tinggi sama seperti isi akhirnya supaya tidak menggeser layout.
- Spinner di tombol hanya bersama teks ("Menyimpan…", "Membuat analisis…", "Menyiapkan PDF…"); saat reduced motion spinner berhenti, teks tetap.
- Tanpa animasi masuk, parallax, atau loop.

## 10. Ikon (Phosphor)

- Library `@phosphor-icons/react` (D19). Server Component mengimpor dari `@phosphor-icons/react/dist/ssr`. Tanpa lucide-react.
- Bobot `bold` untuk semua ikon; `fill` hanya untuk item nav yang aktif. Alasan: garis tebal tetap terbaca di HP untuk mata lansia, dan perubahan bobot memberi tanda halaman aktif selain warna.
- Ukuran 24px di nav, 20px di tombol dan baris.
- Ikon selalu bersama label teks dan diberi `aria-hidden="true"`. Tombol ikon tanpa teks wajib punya `aria-label`.
- Pemetaan awal (owner boleh mengganti):

| Tempat              | Ikon                     | Relevansi                             |
| ------------------- | ------------------------ | ------------------------------------- |
| Beranda             | `House`                  | Halaman awal                          |
| Riwayat             | `ClockCounterClockwise`  | Daftar pengukuran lampau              |
| Catat               | `Plus`                   | Aksi menambah pengukuran              |
| Pengingat           | `Bell`                   | Notifikasi jadwal ukur                |
| Akun                | `UserCircle`             | Pengaturan akun                       |
| Detak tidak teratur | `Heartbeat`              | Sama dengan ikon detak di layar OMRON |
| Info chip kategori  | `Info`                   | Membuka penjelasan                    |
| Ubah / Hapus        | `PencilSimple` / `Trash` | Aksi baris riwayat                    |
| Ekspor PDF          | `FilePdf`                | Jenis file yang diunduh               |
| Pemilih profil      | `CaretDown`              | Membuka daftar profil                 |

## 11. Aset yang belum disetujui (R-23)

- Logo: wordmark teks "TensiKami", Plus Jakarta Sans 700, warna `primary`. Placeholder sampai owner memberi konsep logo.
- Ikon PWA 192, 512, maskable: monogram placeholder, ditandai di `public/icons/README.md` (fase 6).
- Tanpa foto, avatar, ilustrasi, testimoni, atau statistik.
- Grafik (T4.3), **menunggu persetujuan owner**. Tanpa warna baru, hanya token yang sudah ada:
  - SYS: garis 2px `text`. DIA: garis 2px `primary`. PULSE (toggle): garis 2px `text-muted` putus-putus `6 4`. Garis acuan 135 dan 85: `border-strong` titik-titik `2 4`, dinamai di legenda "Batas tensi rumah (135/85)" dan diberi tick sendiri di sumbu Y.
  - Titik sesi: fill kategori (bagian 5), r 5px, cincin 2px `surface`. Kategori juga tertulis di tooltip, jadi warna bukan satu-satunya penanda (jawaban butir 2 bagian 13).
  - Alasan: validator `dataviz` menolak pasangan token ini sebagai palet kategorikal (`text` dan `primary` terlalu dekat untuk deuteranopia, `text-muted` di bawah batas chroma). Identitas garis tetap aman karena SYS selalu di atas DIA (SYS > DIA dijaga skema), garis PULSE dan acuan punya pola garis berbeda, dan legenda selalu ada. Palet seri baru (contoh biru, ungu tua, teal yang lolos validator) ditolak karena menambah 3 warna di luar R-29 dan biru/ungu mudah tertukar dengan warna kategori di tema gelap.

## 12. Bukti kontras

Dijalankan dengan `python ~/.claude/skills/antislop-human/contrast-check.py "<fg>" "<bg>"` (2026-11-27). Output ditempel apa adanya.

Cara membaca: pasangan teks harus PASS di baris `normal text (4.5:1)`. Pasangan non-teks (border, ring fokus, fill chip, titik grafik) diukur dengan batas 3:1 (WCAG 1.4.11), yaitu baris `large text (3.0:1)`. Token non-teks tidak pernah membawa teks, jadi baris `normal text` pada pasangan itu tidak berlaku; tiga baris `FAIL` di bawah semuanya milik `border-strong` dan semuanya PASS di batas 3:1.

Hasil: 56 pasangan, 0 gagal di batas yang berlaku.

Terang (teks, butuh 4.5:1):

```text
$ python contrast-check.py "#23201C" "#F6F3EE"   # text / bg
  ratio: 14.65:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#23201C" "#FFFFFF"   # text / surface
  ratio: 16.22:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5C554C" "#F6F3EE"   # text-muted / bg
  ratio: 6.64:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5C554C" "#FFFFFF"   # text-muted / surface
  ratio: 7.35:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#F6F3EE"   # primary / bg
  ratio: 6.96:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#FFFFFF"   # primary / surface
  ratio: 7.71:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#A52A1F" "#F6F3EE"   # error / bg
  ratio: 6.43:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#A52A1F" "#FFFFFF"   # error / surface
  ratio: 7.12:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#0B5D59"   # on-primary / primary
  ratio: 7.71:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#084744"   # on-primary / primary-hover
  ratio: 10.53:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#2D7A47"   # on-cat / cat-normal
  ratio: 5.27:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#8A6400"   # on-cat / cat-meningkat
  ratio: 5.38:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#C2410C"   # on-cat / cat-derajat-1
  ratio: 5.18:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FFFFFF" "#9F1239"   # on-cat / cat-derajat-2
  ratio: 8.02:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
```

Terang (non-teks, butuh 3:1):

```text
$ python contrast-check.py "#857C70" "#F6F3EE"   # border-strong / bg
  ratio: 3.71:1 | normal text (4.5:1): FAIL | large text  (3.0:1): PASS
$ python contrast-check.py "#857C70" "#FFFFFF"   # border-strong / surface
  ratio: 4.11:1 | normal text (4.5:1): FAIL | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#F6F3EE"   # focus / bg
  ratio: 6.96:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#FFFFFF"   # focus / surface
  ratio: 7.71:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0B5D59" "#FFFFFF"   # primary / surface
  ratio: 7.71:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#084744" "#FFFFFF"   # primary-hover / surface
  ratio: 10.53:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#2D7A47" "#FFFFFF"   # cat-normal / surface
  ratio: 5.27:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#8A6400" "#FFFFFF"   # cat-meningkat / surface
  ratio: 5.38:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#C2410C" "#FFFFFF"   # cat-derajat-1 / surface
  ratio: 5.18:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#9F1239" "#FFFFFF"   # cat-derajat-2 / surface
  ratio: 8.02:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#2D7A47" "#F6F3EE"   # cat-normal / bg
  ratio: 4.76:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#8A6400" "#F6F3EE"   # cat-meningkat / bg
  ratio: 4.86:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#C2410C" "#F6F3EE"   # cat-derajat-1 / bg
  ratio: 4.68:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#9F1239" "#F6F3EE"   # cat-derajat-2 / bg
  ratio: 7.24:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
```

Gelap (teks, butuh 4.5:1):

```text
$ python contrast-check.py "#F3EEE7" "#171513"   # text / bg
  ratio: 15.78:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F3EEE7" "#221F1B"   # text / surface
  ratio: 14.22:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#B9B0A4" "#171513"   # text-muted / bg
  ratio: 8.51:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#B9B0A4" "#221F1B"   # text-muted / surface
  ratio: 7.66:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5BC2B8" "#171513"   # primary / bg
  ratio: 8.55:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5BC2B8" "#221F1B"   # primary / surface
  ratio: 7.70:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FF8A80" "#171513"   # error / bg
  ratio: 7.98:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#FF8A80" "#221F1B"   # error / surface
  ratio: 7.19:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0A2220" "#5BC2B8"   # on-primary / primary
  ratio: 7.80:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#0A2220" "#7FD3CA"   # on-primary / primary-hover
  ratio: 9.56:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#161310" "#5DBB7C"   # on-cat / cat-normal
  ratio: 7.81:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#161310" "#E0B53E"   # on-cat / cat-meningkat
  ratio: 9.56:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#161310" "#F08C52"   # on-cat / cat-derajat-1
  ratio: 7.56:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#161310" "#F27CA0"   # on-cat / cat-derajat-2
  ratio: 7.20:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
```

Gelap (non-teks, butuh 3:1):

```text
$ python contrast-check.py "#8E8477" "#171513"   # border-strong / bg
  ratio: 4.96:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#8E8477" "#221F1B"   # border-strong / surface
  ratio: 4.47:1 | normal text (4.5:1): FAIL | large text  (3.0:1): PASS
$ python contrast-check.py "#7FD3CA" "#171513"   # focus / bg
  ratio: 10.47:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#7FD3CA" "#221F1B"   # focus / surface
  ratio: 9.43:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5BC2B8" "#221F1B"   # primary / surface
  ratio: 7.70:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#7FD3CA" "#221F1B"   # primary-hover / surface
  ratio: 9.43:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5DBB7C" "#221F1B"   # cat-normal / surface
  ratio: 6.93:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#E0B53E" "#221F1B"   # cat-meningkat / surface
  ratio: 8.48:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F08C52" "#221F1B"   # cat-derajat-1 / surface
  ratio: 6.70:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F27CA0" "#221F1B"   # cat-derajat-2 / surface
  ratio: 6.38:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#5DBB7C" "#171513"   # cat-normal / bg
  ratio: 7.69:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#E0B53E" "#171513"   # cat-meningkat / bg
  ratio: 9.41:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F08C52" "#171513"   # cat-derajat-1 / bg
  ratio: 7.44:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
$ python contrast-check.py "#F27CA0" "#171513"   # cat-derajat-2 / bg
  ratio: 7.08:1 | normal text (4.5:1): PASS | large text  (3.0:1): PASS
```

Tidak diukur: `divider` (dekoratif, lihat bagian 4) dan state nonaktif (WCAG 1.4.3 mengecualikan kontrol nonaktif; tetap dibedakan dengan border putus-putus dan teks alasan).

## 13. Untuk diputuskan owner

1. Palet kategori: setuju hijau, kuning tua, oranye, merah tua (terang) dan versi lebih terang di tema gelap, dengan Derajat 2 berwarna merah muda tua di tema gelap (`#F27CA0`) supaya terpisah dari oranye?
2. Batas buta warna di bagian 5 diterima, dengan syarat label teks selalu ada dan grafik memakai penanda kedua (diputuskan di T4.3)?
3. Pemetaan ikon di bagian 10 diterima?
4. Warna grafik di bagian 11 (SYS `text`, DIA `primary`, PULSE `text-muted` putus-putus, garis acuan titik-titik, titik berwarna kategori + kategori di tooltip) diterima?

## Persetujuan

- [x] Disetujui owner. Tanggal: 2026-11-27 (dicatat juga di Development Log rencana).

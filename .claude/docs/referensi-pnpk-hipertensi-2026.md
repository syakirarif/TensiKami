# Referensi Klinis TensiKami: PNPK Tata Laksana Hipertensi Dewasa 2026

Sumber: *Keputusan Menteri Kesehatan RI Nomor HK.01.07/MENKES/303/2026 tentang Pedoman Nasional Pelayanan Klinis Tata Laksana Hipertensi Dewasa*, ditetapkan 17 April 2026 (`kemenkes_pnpk_hipertensi_dewasa_2026.pdf`). Nomor halaman mengikuti nomor cetak "- n -", sama dengan nomor halaman PDF.

## Posisi dokumen ini

- PNPK adalah pedoman **nasional resmi** untuk dokter dan fasilitas kesehatan. Keputusan ini mencabut KMK 4634/2021.
- Sumber utamanya ESC 2024, ESC/ESH 2018, Konsensus PERHI 2021, dan WHO-HEARTS 2020.
- Kedudukannya lebih tinggi dan lebih baru dari Konsensus PERHI 2021. Jika keduanya berbeda, PNPK didahulukan setelah dikonfirmasi dokter (lihat C).
- Banyak tabel berupa gambar. Tabel 2, 10, 14, dan 16 sudah dicek langsung dari halaman PDF.

---

## A. Dipakai di aplikasi

### A1. Klasifikasi tekanan darah (Bab III A, Tabel 1 dan Tabel 2, hal. 9)

Definisi hipertensi: TDS ≥ 140 dan/atau TDD ≥ 90 mmHg di klinik.

Tabel 2 mengutip ESC 2024 (3 kategori):

| Kategori ESC 2024 | Klinik (mmHg) | Rumah / HBPM (mmHg) |
|-------------------|---------------|---------------------|
| TD tidak meningkat (*non-elevated*) | < 120/70 | < 120/70 |
| TD meningkat (*elevated*) | 120/70 – < 140/90 | 120/70 – < 135/85 |
| Hipertensi | ≥ 140/90 | ≥ 135/85 |

Bagian lain PNPK masih memakai pembagian ESC/ESH 2018:

| Kategori | TDS | | TDD | Halaman |
|----------|-----|---|-----|---------|
| Normal-tinggi | 130–139 | dan/atau | 85–89 | 28, 33 |
| Hipertensi derajat 1 | 140–159 | dan/atau | 90–99 | 28–29 |
| Hipertensi derajat 2 | 160–179 | dan/atau | 100–109 | 29 |
| Hipertensi derajat 3 | ≥ 180 | dan/atau | ≥ 110 | 47 |

**Pemakaian:**
- Batas ≥ 140/90 sama dengan `lib/bp.ts` sekarang. Kategori "Hipertensi derajat 1" dan "derajat 2" tetap sah.
- Pilihan untuk kategori di bawah 140/90 belum diputuskan (lihat C1). Aplikasi sekarang memakai ISH 2020 (< 130/85 normal, 130–139/85–89 normal-tinggi).
- Batasan tetap: tabel ini untuk TD klinik. Chip per pengukuran tetap diberi label acuan dan tidak pernah menulis "Anda hipertensi".

### A2. Batas diagnosis dari pengukuran di rumah (Tabel 10, hal. 22)

| Metode | TDS | | TDD |
|--------|-----|---|-----|
| TD klinik | ≥ 140 | dan/atau | ≥ 90 |
| ABPM siang | ≥ 135 | dan/atau | ≥ 85 |
| ABPM malam | ≥ 120 | dan/atau | ≥ 70 |
| ABPM 24 jam | ≥ 130 | dan/atau | ≥ 80 |
| **Rerata HBPM** | **≥ 135** | **dan/atau** | **≥ 85** |

- Rerata HBPM dan ABPM lebih rendah dari TD klinik (hal. 21).
- **Pemakaian:** mengonfirmasi ambang 135/85 yang sudah dipakai (garis "Batas tensi rumah", kartu "Rerata tensi rumah", blok HBPM di PDF). Tidak ada perubahan.
- Angka 130/80 di panduan InaSH 2024 adalah ambang ABPM 24 jam, bukan HBPM. Masalah C di referensi InaSH selesai.

### A3. Protokol HBPM (Bab III C.4.a, hal. 20–21)

- Alat osilometrik yang tervalidasi internasional. Kalibrasi tiap 6–12 bulan.
- Duduk, kaki menapak lantai, punggung bersandar, lengan di meja setinggi jantung.
- Ukur 2 menit setelah duduk. Setelah olahraga, tunggu 30 menit.
- Jangan mengobrol atau menyilangkan kaki.
- **Pagi:** 1 jam setelah bangun, sudah buang air kecil, **sebelum sarapan dan sebelum minum obat**.
- **Malam:** sebelum tidur.
- Minimal 2 kali tiap sesi, jeda 1 menit.
- Hasil akhir: rerata ≥ 3 hari (dianjurkan 7 hari), pagi dan malam dipisah.
- Pengukuran hari pertama diabaikan.
- Pasien perlu edukasi cara mengukur dan mencatat.

**Pemakaian:** sama dengan A3 acuan PERHI 2021, kecuali urutan minum obat (lihat C2). Field `period`, rerata, dan aturan hari pertama tetap.

### A4. Persiapan dan prosedur pengukuran (Bab III C.3, hal. 16–17; Tabel 9, hal. 18–19)

- Tenang, tidak cemas, tidak kesakitan. Istirahat 5 menit sebelum mengukur di klinik.
- Tanpa kafein, rokok, atau olahraga minimal 30 menit sebelumnya.
- Hindari obat berisi stimulan seperti fenilefrin atau pseudoefedrin (obat flu, obat tetes mata).
- Tidak menahan buang air kecil atau besar. Tidak memakai pakaian ketat di lengan. Diam, tidak berbicara.
- Manset standar 12–13 × 35 cm. Lingkar lengan atas > 32 cm memakai manset lebih besar.
- Ukur 3 kali dengan jeda 1–2 menit. TD = rerata 2 pengukuran terakhir. Ukur ulang jika 2 pengukuran pertama berbeda > 10 mmHg.
- Kunjungan pertama: ukur kedua lengan, lalu pakai lengan dengan TD lebih tinggi.
- Beda TDS > 15 mmHg antar lengan mengarah ke penyakit vaskular.
- Alat otomatis tidak valid pada fibrilasi atrium (hal. 17). Periksa nadi untuk mendeteksi aritmia.

**Pemakaian:**
- Checklist panduan ukur, field `arm`, dan saran "Ukur sekali lagi" bila beda > 10 mmHg. Sama dengan acuan 2021.
- Teks panduan baru: "Jika Anda punya gangguan irama jantung (misalnya fibrilasi atrium), hasil tensimeter digital bisa kurang akurat. Tanyakan ke dokter."

### A5. Hipertensi krisis (Bab III D.8.b, hal. 47–52)

- Hipertensi emergensi: derajat 3 (TDS ≥ 180 dan/atau TDD ≥ 110) **dengan** kerusakan organ akut. Mengancam jiwa dan butuh penanganan segera.
- Gejala yang disebut: sakit kepala, gangguan penglihatan, nyeri dada, sesak napas, pusing, kelemahan atau gangguan saraf, mengantuk berat, kejang, penurunan kesadaran.
- Hipertensi urgensi: TD berat tanpa kerusakan organ. Umumnya tidak perlu rawat inap.
- Kenaikan mendadak bisa dipicu obat simpatomimetik, nyeri dada berat, atau stres berat (hal. 49).

**Pemakaian:**
- Mengonfirmasi ambang peringatan IGD ≥ 180/110 di `lib/bp.ts` (`isVeryHigh`). Tidak ada perubahan angka.
- Teks peringatan bisa menyebut gejala di atas: "Jika disertai nyeri dada, sesak, sakit kepala hebat, gangguan penglihatan, lemah sesisi tubuh, atau bingung, segera ke IGD."
- Aplikasi tidak membedakan emergensi dan urgensi. Penilaian itu wewenang dokter.

### A6. Gaya hidup (Bab III D.1–3, hal. 24–29; Tabel 18, hal. 34)

- Garam < 5 g/hari. Natrium ≤ 2 g/hari, setara 1 sendok teh garam dapur. Target 1.500 mg/hari menurunkan TD lebih besar. Mengurangi 1.000 mg/hari dari kebiasaan sudah bermanfaat.
- Natrium juga ada di MSG, makanan awetan dan kaleng, serta daging olahan.
- Pola makan DASH: sayur, buah, kacang, susu rendah lemak, unggas, ikan, minyak nabati non-tropis. Rendah gula, minuman manis, daging merah, dan lemak jenuh.
- IMT ideal 18,5–22,9 kg/m². Hindari obesitas (IMT > 25). Lingkar pinggang < 90 cm (laki-laki), < 80 cm (perempuan).
- Aerobik intensitas sedang 30–60 menit, 5–7 kali/minggu. Aktivitas ringan sehari-hari juga dihitung (mengepel, menyapu, mencuci mobil).
- Pemanasan dan pendinginan 5–10 menit. Penderita obesitas lebih baik memilih olahraga tanpa beban tubuh, misalnya berenang.
- Hindari menahan napas saat angkat beban (manuver Valsava).
- Jangan berolahraga bila TD mencapai 200/105 mmHg. Konsultasikan ke dokter (hal. 29).
- Berhenti merokok.

**Pemakaian:**
- Menggantikan A6 acuan 2021 sebagai grounding utama saran gaya hidup AI. Isinya sejalan, angkanya sama.
- Label IMT di profil tetap (18,5–22,9 ideal, > 25 obesitas).
- Kandidat aturan: jika pengukuran terakhir ≥ 200/105, AI dan aplikasi tidak menyarankan olahraga.

### A7. Target pengobatan (Tabel 14 dan 15, hal. 30–31)

- Target awal < 140/90. Jika dapat ditoleransi, 130/80 atau lebih rendah.
- Usia 18–64 tahun: TDS < 130, tetapi tidak < 120.
- Usia 65 tahun ke atas: TDS 130–139.
- TDD 70–79 untuk semua kelompok.
- Lansia (Bab III D.9.a, hal. 60): target < 140/80, TDS tidak kurang dari 130. Lansia rentan: TDS 130–150.
- Evaluasi gaya hidup dan obat dalam 4–6 minggu (hal. 31).

**Pemakaian:** konteks prompt AI saja, ditulis sebagai "target pribadi ditentukan dokter". Target ini untuk pasien yang sedang diobati, jadi tidak tampil sebagai garis grafik. Sama dengan A5 acuan 2021.

### A8. Kapan disarankan ke dokter (Tabel 3, hal. 10; Bab III H, hal. 86)

- TD > 140/90 selama 3 bulan berturut-turut.
- Target TD tidak tercapai dalam 3 bulan dengan obat.
- Hipertensi derajat 2–3 pada usia < 40 tahun.
- TD lansia yang tiba-tiba memburuk.
- Keringat, sakit kepala, cemas, atau berdebar yang berulang.
- Mendengkur, henti napas saat tidur, mengantuk di siang hari.
- Kehamilan dengan TD tinggi.
- Krisis hipertensi atau tanda kerusakan organ (A5).

**Pemakaian:**
- Rule "Kapan ke dokter" di prompt AI, digabung dengan A8 acuan 2021 dan A5 referensi InaSH 2024.
- Kandidat aturan otomatis: rerata HBPM ≥ 135/85 di 3 bulan berturut-turut, maka tampil saran kontrol ke dokter.

### A9. Populasi khusus

| Kelompok | Isi PNPK | Pemakaian |
|----------|----------|-----------|
| Diabetes tipe 2 (hal. 64–65) | Semua pasien DM tipe 2 dengan hipertensi sebaiknya rutin mengukur TD di rumah. | Alasan produk dan teks edukasi. |
| Kehamilan (hal. 52–55) | TDS > 170 atau TDD > 110 pada ibu hamil adalah gawat darurat dan perlu rujukan segera. | Kandidat: ambang IGD lebih rendah jika profil ditandai hamil. Butuh field baru dan persetujuan dokter. |
| Lansia (hal. 57–60) | Diagnosis dikonfirmasi dengan pengukuran di rumah. Risiko hipotensi ortostatik dan jatuh. Pembatasan garam terlalu ketat berisiko. | Saran AI untuk umur ≥ 80 tahun tidak mendorong diet garam sangat ketat atau turun berat badan. |
| Fibrilasi atrium (hal. 17) | Alat otomatis tidak valid. | Teks panduan (A4). |

### A10. White coat dan masked hypertension (Bab III D.8.d, hal. 55–57)

- *White coat*: TD tinggi di klinik, normal di rumah. Pemeriksaan TD di luar klinik dianjurkan minimal tiap 2 tahun.
- *Masked*: TD normal di klinik, tinggi di rumah. Lebih sering pada usia muda dengan TD klinik 130–139/80–89.

**Pemakaian:** konten halaman Panduan untuk menjelaskan kenapa catatan di rumah penting. Aplikasi tidak menyimpulkan pengguna mengalami salah satunya.

---

## B. Tidak dipakai, dan alasannya

| Bagian | Alasan |
|--------|--------|
| Obat, dosis, waktu minum, kombinasi, dan obat IV krisis (Tabel 17, 19–24, 27; Gambar 2–7) | Anti-goal: aplikasi tidak memberi saran obat atau dosis. Dipakai hanya sebagai larangan di prompt AI. |
| Stratifikasi risiko SCORE dan WHO-HEARTS (Tabel 5–8) | Butuh kolesterol, gula darah, dan penilaian dokter. |
| Penilaian HMOD (Tabel 11) dan hipertensi sekunder (Tabel 4, Bab III E) | Butuh EKG, lab, dan pencitraan. |
| Hipertensi resisten dan terapi berbasis perangkat (Bab III D.8.a) | Wewenang dokter spesialis. |
| Perioperatif, PGK, PJK, stroke, gagal jantung, retinopati (Bab III D.6.c, D.10) | Di luar cakupan aplikasi pencatatan. |
| Hipertensi anak | Aplikasi untuk dewasa. PNPK merujuk ke PNPK Hipertensi Anak. |
| Resep latihan rinci: % heart rate reserve, % 1-RM (hal. 28–29) | Butuh uji latih dan pengawasan. AI hanya memakai saran umum di A6. |

---

## C. Perlu konfirmasi dokter

1. **Klasifikasi kategori.** Tabel 1 menulis "optimal, normal, normal-tinggi, derajat 1–3" (ESC/ESH 2018). Tabel 2 menampilkan 3 kategori ESC 2024. Aplikasi memakai ISH 2020 dari PERHI 2021. Pilihan:
   - (a) tetap ISH 2020, sebagai acuan PERHI yang masih berlaku;
   - (b) ganti ke ESC 2024 klinik (< 120/70, 120/70–139/89, ≥ 140/90);
   - (c) gabungan: ESC 2024 untuk status rerata HBPM, derajat 1 dan 2 untuk chip per pengukuran.
   Ambang ≥ 140/90 dan ≥ 180/110 tidak berubah di semua pilihan.
   **Keputusan owner 2026-11-29: (c)**, dengan kategori tengah berlabel "Meningkat": Normal < 120/70, Meningkat 120/70–139/89, Hipertensi derajat 1, Hipertensi derajat 2. Status rerata HBPM tiga tingkat: < 120/70, 120/70 sampai < 135/85, ≥ 135/85. Lihat PRD v1.2 §6 dan devplan D31. Batas DIA 70 tetap perlu dikonfirmasi dokter.
2. **Minum obat sebelum atau sesudah ukur pagi.** PNPK 2026 (hal. 21): *sebelum* minum obat. PERHI 2021: *sudah* minum obat. Aplikasi sekarang mengikuti 2021 di `components/readings/measurement-guide.tsx:11`. Perlu keputusan dokter. PNPK lebih baru dan sejalan dengan ESH.
3. **Inkonsistensi IMT dan lingkar pinggang.** Isi bab (hal. 27, Tabel 18): IMT 18,5–22,9 dan lingkar pinggang < 90/80 cm. Rangkuman Bab IV (hal. 87): IMT 20–25, obesitas > 30, lingkar pinggang < 94/80 cm (angka Eropa). Aplikasi tetap memakai angka isi bab yang sesuai populasi Asia.
4. **Ambang kehamilan.** Butuh keputusan produk dan dokter sebelum menambah field "hamil" di profil.
5. **Ambang olahraga 200/105.** Angka ini dikutip dari teks hal. 29. Pastikan dengan dokter sebelum dipakai sebagai aturan.

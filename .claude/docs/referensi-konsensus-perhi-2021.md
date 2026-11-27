# Referensi Klinis TensiKami: Konsensus PERHI 2021

Sumber: *Konsensus Penatalaksanaan Hipertensi 2021: Update Konsensus PERHI 2019*, Perhimpunan Dokter Hipertensi Indonesia, Jakarta, Februari 2021 (`konsensus-hipertensi-2021.pdf`). Nomor halaman mengikuti nomor cetak di buku.

Dokumen ini memilah isi konsensus yang dipakai TensiKami dan yang sengaja tidak dipakai. Aplikasi memakai konsensus sebagai acuan tampilan dan edukasi, bukan untuk mendiagnosis.

---

## A. Dipakai di aplikasi

### A1. Klasifikasi tekanan darah klinik (Tabel 1, hal. 5)

Diadopsi dari 2020 ISH Global Hypertension Practice Guidelines. Menggantikan klasifikasi 2019 (kategori Optimal dan Derajat 3 dihapus).

| Kategori | SYS (mmHg) | | DIA (mmHg) |
|----------|-----------|---|-----------|
| Normal | < 130 | dan | < 85 |
| Normal-tinggi | 130–139 | dan/atau | 85–89 |
| Hipertensi derajat 1 | 140–159 | dan/atau | 90–99 |
| Hipertensi derajat 2 | ≥ 160 | dan/atau | ≥ 100 |

- Kategori diambil dari nilai yang lebih berat antara SYS dan DIA.
- Teks PDF hasil ekstraksi menampilkan ">160" dan ">100". Sumber ISH 2020 memakai ≥ 160 dan ≥ 100. Cocokkan dengan halaman 5 versi cetak.
- **Pemakaian:** chip kategori per pengukuran, warna titik grafik, kolom kategori di tabel PDF.
- **Batasan:** tabel ini untuk pengukuran di klinik. Satu kali pengukuran tidak cukup untuk diagnosis (Bab 7, hal. 14). Chip harus diberi label "Acuan klasifikasi klinik" dan aplikasi tidak pernah menulis "Anda hipertensi".

### A2. Batas diagnosis untuk pengukuran di rumah (Tabel 3, hal. 14)

| Metode | SYS | | DIA |
|--------|-----|---|-----|
| Klinik | 140 | dan/atau | 90 |
| Rerata HBPM (rumah) | 135 | dan/atau | 85 |

- Rerata TD di rumah lebih rendah dari TD klinik (hal. 13).
- **Pemakaian:** garis acuan 135/85 di grafik ("Batas tensi rumah"), status kartu "Rerata tensi rumah" di Beranda, dan blok HBPM di PDF.

### A3. Protokol HBPM (Bab 5, hal. 10–12)

- Posisi duduk, kaki menapak lantai, punggung bersandar, lengan di permukaan datar setinggi jantung.
- Istirahat 2 menit sebelum mengukur. Setelah olahraga, tunggu 30 menit.
- Jangan mengobrol atau menyilangkan kaki saat mengukur.
- **Pagi:** 1 jam setelah bangun, sudah buang air kecil, belum sarapan, sudah minum obat.
- **Malam:** sebelum tidur.
- Minimal 2 kali pengukuran tiap sesi, jeda 1 menit.
- Hasil akhir: rerata dari ≥ 3 hari (dianjurkan 7 hari), pagi dan malam dipisah.
- Pengukuran hari pertama diabaikan.
- Kalibrasi alat tiap 6–12 bulan.

**Pemakaian:**
- Panduan ukur (checklist) di halaman Catat.
- Field `period` (pagi / malam / lainnya) per pengukuran.
- Tombol "Catat pengukuran ke-2" setelah simpan.
- Perhitungan "Rerata tensi rumah" di `lib/bp.ts` dan PDF.
- Isi pengingat default: "Pagi 1 jam setelah bangun" dan "Malam sebelum tidur".

### A4. Persiapan dan prosedur pengukuran (Bab 3, hal. 6–9)

- Tenang dan tidak cemas. Tidak minum kafein, merokok, atau olahraga minimal 30 menit sebelumnya.
- Tidak memakai obat stimulan seperti fenilefrin atau pseudoefedrin (obat flu, obat tetes mata).
- Tidak menahan buang air kecil atau buang air besar. Tidak memakai pakaian ketat di lengan. Ruangan tenang.
- Manset sesuai lingkar lengan atas. Lingkar lengan > 32 cm memakai manset ukuran besar. Manset tidak dipasang di atas pakaian.
- Ukur lagi jika pengukuran pertama dan kedua berbeda > 10 mmHg.
- Pasien baru: ukur kedua lengan, lalu gunakan lengan dengan TD lebih tinggi sebagai acuan (hal. 8–9).
- Beda SYS > 15 mmHg antar lengan mengarah ke penyakit vaskular (Bab 4, hal. 9).

**Pemakaian:**
- Checklist panduan ukur.
- Field opsional `arm` (kiri / kanan).
- Saran "Ukur sekali lagi" bila 2 pengukuran dalam satu sesi berbeda > 10 mmHg SYS.
- Ikon "OK" manset di OMRON terkait pemasangan manset yang benar.

### A5. Target pengobatan (Gambar 3, hal. 30)

- Penurunan minimal 20/10 mmHg, idealnya < 140/90.
- Usia < 65 tahun: target < 130/80 jika dapat ditoleransi (idealnya > 120/70).
- Usia ≥ 65 tahun: target < 140/90 jika dapat ditoleransi, disesuaikan per individu.

**Pemakaian:** konteks untuk prompt AI saja, ditulis sebagai "target pribadi ditentukan dokter". Target ini untuk pasien yang sedang diobati, jadi tidak tampil sebagai garis di grafik.

### A6. Intervensi pola hidup (Bab 11.1, hal. 25–28)

- Natrium ≤ 2 g/hari (setara 5–6 g garam dapur, kira-kira 1 sendok teh). Hindari makanan tinggi garam.
- Makanan seimbang: sayur, kacang-kacangan, buah segar, susu rendah lemak, gandum, ikan, lemak tak jenuh. Batasi daging merah dan lemak jenuh.
- Berat badan ideal IMT 18,5–22,9 kg/m². Cegah obesitas (IMT > 25).
- Lingkar pinggang < 90 cm (laki-laki), < 80 cm (perempuan).
- Olahraga aerobik intensitas sedang ≥ 30 menit, 5–7 hari per minggu (jalan, joging, bersepeda, berenang).
- Berhenti merokok. Batasi alkohol.

**Pemakaian:**
- Satu-satunya sumber saran gaya hidup yang boleh disebut AI (grounding di system instruction).
- Label IMT di profil dan PDF: "Di bawah ideal" (< 18,5), "Ideal" (18,5–22,9), "Di atas ideal" (23–25), "Obesitas" (> 25).

### A7. Faktor risiko yang relevan dengan data aplikasi (Tabel 6, hal. 19–21)

- Jenis kelamin (laki-laki > perempuan) dan usia.
- Overweight atau obesitas.
- Denyut jantung istirahat > 80 kali/menit.
- Tekanan nadi (SYS − DIA) > 60 mmHg pada usia tua, sebagai tanda kekakuan arteri.

**Pemakaian:**
- Konteks prompt AI (umur, jenis kelamin, IMT, rerata nadi, rerata tekanan nadi).
- Rerata nadi dan rerata tekanan nadi tampil di ringkasan PDF untuk dokter.

### A8. Kapan disarankan ke dokter (Bab 7 hal. 14, Bab 10 hal. 25, Tabel 7 hal. 23)

- Rerata TD di rumah ≥ 135/85.
- Usia < 40 tahun dengan hipertensi derajat 2 ke atas.
- TD naik mendadak padahal riwayatnya normal.
- TD derajat 3 (≥ 180/110) tetap disebut sebagai faktor risiko tinggi di Tabel 7.

**Pemakaian:**
- Rule bagian "Kapan ke dokter" di prompt AI.
- Teks status di kartu "Rerata tensi rumah".
- Ambang peringatan IGD ≥ 180/110.

---

## B. Tidak dipakai, dan alasannya

| Bagian | Alasan |
|--------|--------|
| Obat antihipertensi, kontraindikasi, efek samping (Bab 11.4–11.5, Tabel 8–10) | Anti-goal: aplikasi tidak memberi saran obat atau dosis. Dipakai hanya sebagai larangan di prompt AI. |
| Penilaian HMOD (Tabel 4) dan stratifikasi risiko SCORE (Tabel 5, 7, Gambar 1) | Butuh EKG, lab, dan pencitraan yang tidak dicatat aplikasi. Penilaiannya wewenang dokter. |
| ABPM (Bab 6) | Pengukuran 24 jam dengan alat khusus, bukan alur OMRON di rumah. |
| Prosedur stetoskop dan hipotensi ortostatik (Bab 3) | Prosedur klinik, tidak relevan untuk alat digital di rumah. |
| COVID-19 dan biomarker (Bab 12–15.1) | Di luar cakupan aplikasi. |
| Telemedicine (Bab 15.2, hal. 44–45) | Tidak diimplementasikan. Menjadi pendukung alasan produk: konsensus menganjurkan pemantauan TD di luar klinik. |

---

## C. Perlu konfirmasi dokter

- Arti "hari pertama diabaikan" untuk pencatatan terus-menerus. Interpretasi aplikasi: di setiap rentang ringkasan, data dari hari pertama yang punya pengukuran tidak ikut dihitung.
- Apakah Tabel 1 (klasifikasi klinik) layak ditampilkan per pengukuran rumah, atau cukup status rerata HBPM.
- Cek apakah sudah ada konsensus PERHI yang lebih baru dari 2021 sebelum rilis.

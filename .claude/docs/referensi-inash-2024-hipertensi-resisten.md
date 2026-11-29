# Referensi Klinis TensiKami: Panduan Hipertensi Resisten InaSH 2024

Sumber: *Panduan Pengenalan dan Tatalaksana Hipertensi Resisten di Indonesia 2024*, Perhimpunan Dokter Hipertensi Indonesia (PERHI/InaSH), editor Siska Suridanda Danny, Jakarta 2024, ISBN 978-623-99494-3-3 (`Konsensus InaSH 2024.pdf`). Nomor halaman mengikuti nomor cetak di buku (halaman PDF = halaman cetak + 11).

## Posisi dokumen ini

- Buku ini **bukan** pengganti Konsensus PERHI 2021. Isinya khusus **hipertensi resisten** (TD tidak terkontrol walau sudah 3 obat), ditulis untuk dokter.
- Buku ini tidak memuat tabel klasifikasi TD umum, ambang IGD, atau protokol HBPM lengkap. Untuk hal itu tetap pakai [referensi-konsensus-perhi-2021.md](referensi-konsensus-perhi-2021.md).
- Sebagian besar isi (obat, dosis, LFG, skrining lab, denervasi ginjal) di luar cakupan aplikasi.
- Dokumen ini hanya mencatat hal yang menguatkan, melengkapi, atau berbeda dari acuan 2021.

---

## A. Dipakai di aplikasi

### A1. Pemantauan TD di rumah (Bab II A.4, hal. 8)

- PERHI menganjurkan pemantauan TD di rumah bagi semua orang dengan TD tinggi. Tujuannya membantu dokter menilai keberhasilan pengobatan dan menghindari efek "white coat".
- Pemantauan di rumah **bukan pengganti** kunjungan rutin ke dokter.
- Rerata dari pengukuran selama **3 hingga 7 hari**, pengukuran ulang **pagi, siang, dan malam**, posisi duduk.
- Observasi jangka panjang: ulangi pengukuran **selama 1 minggu setiap 3 bulan**.

**Pemakaian:**
- Menguatkan alasan produk dan rentang rerata 3 sampai 7 hari (A3 acuan 2021).
- Teks disclaimer: "Catatan di rumah tidak menggantikan kontrol ke dokter."
- Kandidat fitur: pengingat "minggu pemantauan" 7 hari setiap 3 bulan. Belum ada di PRD.
- Periode `siang` tidak ditambahkan. Acuan 2021 (pagi dan malam) tetap dipakai, periode `lainnya` sudah menampung pengukuran siang.

### A2. Ukuran manset (Tabel 1, hal. 8)

Diadaptasi dari Konsensus Pengukuran TD di Luar Klinik PERHI 2022.

| Pengguna | Ukuran manset |
|----------|---------------|
| Anak-anak atau dewasa kurus | 12 × 18 cm |
| Dewasa | 12 × 26 cm |
| Dewasa dengan lengan besar | 12 × 40 cm |

- Manset terlalu kecil adalah kesalahan paling umum dan membuat hasil terlalu tinggi (hal. 7).
- Tempat standar pengukuran adalah lengan atas. Alat di pergelangan tangan atau jari memberi hasil berbeda (hal. 7).
- Tensimeter elektrik diterima sebagai alat ukur standar (hal. 7).
- Posisi duduk dianjurkan oleh sebagian besar panduan (hal. 7).

**Pemakaian:** checklist panduan ukur di halaman Catat dan halaman Panduan. Melengkapi A4 acuan 2021 ("lingkar lengan > 32 cm memakai manset besar").

### A3. Gaya hidup (Bab III A.1, hal. 21–23; Gambar 7 Langkah 1, hal. 34)

- Natrium < 2.400 mg/hari (Gambar 7). Diet DASH menurunkan natrium ke 1.500–2.300 mg/hari dan menurunkan TD sekitar 5,5/3 mmHg.
- Diet Mediterania: tinggi serat, buah, sayur, biji-bijian, kacang, ikan. Batasi gula dan makanan olahan.
- Aktivitas fisik 40 menit, 4 kali seminggu. Jalan cepat 150 menit per minggu.
- Turun berat badan sekitar 10 kg berhubungan dengan penurunan TD sekitar 6,0/4,6 mmHg.
- Alkohol: laki-laki maksimal 2 gelas per hari, perempuan 1 gelas per hari.
- Tidur ≥ 6 jam tanpa gangguan (Gambar 7).
- Teknik relaksasi: tai chi, yoga, program pengurangan stres berbasis kesadaran (MBSRP).
- Hindari merokok, mengunyah tembakau, dan vape (hal. 20).

**Pemakaian:**
- Grounding tambahan untuk saran gaya hidup AI, di samping A6 acuan 2021.
- Angka acuan natrium beda tipis: 2021 menulis ≤ 2 g/hari, 2024 menulis < 2.400 mg/hari. Aplikasi tetap memakai angka 2021 yang lebih ketat.
- Puasa intermiten (hal. 22) **tidak** dipakai sebagai saran AI. Buktinya dari studi kecil dan bisa berisiko untuk pengguna dengan diabetes atau yang minum obat.

### A4. Obat dan zat yang bisa menaikkan TD (Bab II C.3, hal. 18–19; Tabel 2, hal. 11)

- Obat antinyeri golongan OAINS: naik 2–5 mmHg. Aspirin dosis rendah tidak.
- Obat flu dan dekongestan (pseudoefedrin, efedrin).
- Kortikosteroid, pil KB berisi estrogen, sebagian antidepresan dan antipsikotik.
- Suplemen: ginseng, licorice (akar manis), Ma Huang.
- Obat diet (sibutramin, fenilpropanolamin).
- Efeknya biasanya hilang saat obat dihentikan.

**Pemakaian:**
- Panduan ukur: "Catat jika baru minum obat flu atau obat antinyeri", sejalan dengan A4 acuan 2021 (fenilefrin, pseudoefedrin).
- AI boleh menyebut bahwa beberapa obat bebas dan suplemen dapat menaikkan TD, lalu menyarankan bertanya ke dokter atau apoteker. AI tetap **tidak** menyarankan menghentikan atau mengganti obat.

### A5. Tanda untuk menyarankan ke dokter (Bab II B.2, hal. 10; Simpulan hal. 16)

- TD yang tadinya terkontrol tiba-tiba naik.
- TD tinggi pada usia < 30 tahun tanpa obesitas, tanpa riwayat keluarga, tanpa faktor risiko lain.
- Hipertensi muncul > 160/100 mmHg setelah usia 55 tahun (Tabel 2).
- TD naik mendadak disertai sakit kepala berdenyut, berdebar, dan berkeringat (Tabel 2).
- Mendengkur keras, henti napas saat tidur, mengantuk di siang hari (Tabel 2, kecurigaan OSA).
- TD tetap tinggi walau sudah minum 3 jenis obat.

**Pemakaian:**
- Rule tambahan bagian "Kapan ke dokter" di prompt AI. Bentuknya saran konsultasi, bukan dugaan penyakit.
- Kandidat deteksi di aplikasi: "rerata 7 hari terakhir jauh lebih tinggi dari rerata 30 hari sebelumnya". Ambang angka perlu ditetapkan dokter (lihat C).
- Usia dan riwayat keluarga perlu data profil. Riwayat keluarga belum dicatat aplikasi.

### A6. Kepatuhan minum obat (Bab II A.2, hal. 5–6; Tabel 4, hal. 31)

- Ketidakpatuhan minum obat adalah penyebab pertama "hipertensi resisten palsu" yang harus disingkirkan.
- Data TD di luar klinik (HBPM) dipakai dokter untuk menilai respons obat, efek makanan, dan pola TD.

**Pemakaian:** alasan produk untuk ekspor PDF ke dokter. Pencatatan minum obat belum ada di PRD dan menjadi kandidat fitur, tanpa menyebut nama atau dosis obat.

---

## B. Tidak dipakai, dan alasannya

| Bagian | Alasan |
|--------|--------|
| Langkah terapi obat 1–6, dosis, pilihan diuretik per LFG (Bab III B, Gambar 7, Tabel 4–5) | Anti-goal: aplikasi tidak memberi saran obat atau dosis. Dipakai hanya sebagai larangan di prompt AI. |
| Skrining hipertensi sekunder, tes lab dan pencitraan (Tabel 3, Gambar 2) | Butuh pemeriksaan klinik. Penilaiannya wewenang dokter. |
| Denervasi arteri renalis (Bab IV, Gambar 8, Tabel 6) | Prosedur invasif di rumah sakit. |
| Terapi berbasis alat: baroreflex, tDCS, TMS, TENS (Bab III A.2) | Prosedur klinik, bukti masih terbatas. |
| Epidemiologi, prognosis, dipping malam (Bab I) | Butuh ABPM 24 jam. Aplikasi tidak bisa menilai pola dipping dari HBPM. |
| Target TD hipertensi resisten < 140/90, < 130/80 jika dapat ditoleransi (Tabel 5) | Target pribadi ditentukan dokter. Sama dengan A5 acuan 2021: tidak tampil sebagai garis grafik. |

---

## C. Perlu konfirmasi dokter

- **Ambang HBPM.** Definisi di hal. 1 menulis TD di luar klinik "24 jam" tidak terkontrol bila TDS ≥ 130 atau TDD ≥ 80 mmHg. Angka ini ambang ABPM 24 jam versi ESH 2023, bukan ambang rerata HBPM. Aplikasi tetap memakai 135/85 dari Tabel 3 acuan 2021 sampai dokter memastikan.
- **Inkonsistensi internal.** Gambar 6 (hal. 33) menulis "TD klinik > 130/80", sedangkan teks hal. 1 dan Tabel 5 menulis ≥ 140/90. Jangan kutip Gambar 6 sebagai ambang.
- **Pengukuran siang.** Hal. 8 menyebut pagi, siang, dan malam. Acuan 2021 hanya pagi dan malam. Perlu keputusan: tetap dua sesi, atau siang menjadi opsional.
- **Ambang "naik mendadak".** Buku tidak memberi angka. Perlu angka dari dokter sebelum dijadikan aturan otomatis.
- Cek PNPK Kemenkes 2026 (`kemenkes_pnpk_hipertensi_dewasa_2026.pdf`) sebelum menetapkan acuan final. Dokumen itu lebih baru dan bersifat nasional.

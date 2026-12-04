import {
  type BpCategory,
  HOME_BP_NOT_ENOUGH_TEXT,
  HOME_BP_STATUS_TEXT,
  IGD_WARNING_TEXT,
} from "@/lib/bp";

// PRD §6 Panduan, US12, D30. Clinical text comes only from part A of the three reference files in
// .claude/docs; a doctor reviews it before release (T9.7). The unit test scans this file for banned words.

export type GuideSource = { dokumen: string; bab: string; halaman: string };
export type GuideBlock =
  string | { list: readonly string[] } | { table: "kategori" };
export type GuideTopic = {
  id: string;
  title: string;
  body: readonly GuideBlock[];
};
export type ClinicalTopic = GuideTopic & { sources: readonly GuideSource[] };

// PRD §6 Panduan ukur, verbatim (PNPK 2026 Bab III C.3 sampai C.4, PERHI 2021 Bab 3 dan Bab 5).
// One copy for the Catat panel and Panduan #cara-ukur (US12).
export const MEASUREMENT_STEPS: readonly string[] = [
  "Duduk bersandar, kaki menapak, lengan di meja setinggi jantung.",
  "Istirahat 2 menit. Tidak kafein, rokok, atau olahraga 30 menit sebelumnya.",
  "Tidak menahan buang air. Manset langsung di kulit, tidak di atas baju.",
  "Tidak bicara dan tidak menyilangkan kaki.",
  "Pagi: 1 jam setelah bangun, sebelum sarapan. Malam: sebelum tidur.",
  'Jika minum obat tensi: centang "Saya minum obat tensi" di Opsi lanjutan, lalu pilih ukur sebelum atau sesudah minum obat.',
];

// Inclusive bounds; null means open. Must match bpCategory() (checked in the unit test).
export type Bound = { min: number | null; max: number | null };
export const CATEGORY_ROWS: readonly {
  category: BpCategory;
  systolic: Bound;
  diastolic: Bound;
}[] = [
  {
    category: "normal",
    systolic: { min: null, max: 119 },
    diastolic: { min: null, max: 69 },
  },
  {
    category: "meningkat",
    systolic: { min: 120, max: 139 },
    diastolic: { min: 70, max: 89 },
  },
  {
    category: "derajat-1",
    systolic: { min: 140, max: 159 },
    diastolic: { min: 90, max: 99 },
  },
  {
    category: "derajat-2",
    systolic: { min: 160, max: null },
    diastolic: { min: 100, max: null },
  },
];

export function formatRange({ min, max }: Bound): string {
  if (min === null) return `< ${max! + 1}`;
  if (max === null) return `≥ ${min}`;
  return `${min}–${max}`;
}

export const CARA_PAKAI: readonly GuideTopic[] = [
  {
    id: "mencatat",
    title: "Mencatat pengukuran",
    body: [
      "Ketuk Catat di tengah menu bawah. Isi SYS, DIA, lalu PULSE, urutan yang sama dengan layar tensimeter.",
      'Ukur 2 kali dengan jeda 1 menit. Setelah menyimpan yang pertama, ketuk "Catat pengukuran ke-2" di pesan yang muncul.',
      "Pengukuran yang berjarak paling lama 10 menit dihitung sebagai satu sesi.",
    ],
  },
  {
    id: "profil",
    title: "Satu akun, banyak profil",
    body: [
      "Satu akun bisa mencatat tensi beberapa anggota keluarga. Pindah profil lewat chip nama di bagian atas layar.",
      "Data tiap profil terpisah: Beranda, Riwayat, Catat, dan Ekspor memakai profil yang tampil di chip itu. Tambah atau ubah profil dari Pengaturan, lalu pilih Profil.",
    ],
  },
  {
    id: "beranda",
    title: "Membaca Beranda",
    body: [
      "Beranda menampilkan pengukuran terakhir, grafik SYS dan DIA, rerata tensi rumah, dan ringkasan angka.",
      'Grafik memakai satu titik per sesi. Garis "Batas tensi rumah" di grafik menandai 135/85.',
      "Rentang bisa diganti: 7, 30, atau 90 hari, atau tanggal pilihan sendiri.",
    ],
  },
  {
    id: "ekspor",
    title: "Ekspor PDF untuk dokter",
    body: [
      "Buka Riwayat, lalu ketuk Ekspor PDF. Pilih profil dan rentang, cek jumlah pengukuran, lalu ketuk Unduh PDF.",
      "PDF berisi data diri profil, rerata tensi rumah, ringkasan, grafik, dan daftar pengukuran. Bawa atau kirim file itu saat kontrol ke dokter.",
    ],
  },
  {
    id: "pengingat",
    title: "Pengingat dan Layar Utama",
    body: [
      "Buka Pengingat untuk mengatur jam dan hari ukur, lalu ketuk Aktifkan notifikasi.",
      "Di iPhone, pasang TensiKami ke Layar Utama dulu: ketuk Bagikan, lalu Tambahkan ke Layar Utama. Tanpa itu, notifikasi tidak tiba.",
      "Di Android, pilih Instal aplikasi dari menu browser.",
    ],
  },
  {
    id: "analisis-ai",
    title: "Analisis AI",
    body: [
      "Analisis AI memakai Gemini dari Google dan perlu dinyalakan dulu di Pengaturan. Analisis butuh minimal 5 pengukuran.",
      "Yang dikirim: umur, jenis kelamin, tinggi, berat, serta angka dan waktu pengukuran. Nama, tanggal lahir, dan catatan tidak dikirim.",
      'Hasilnya selalu berlabel "Dibuat oleh AI" dan bukan diagnosis.',
    ],
  },
  {
    id: "data-privasi",
    title: "Data dan privasi",
    body: [
      "Data tensi hanya bisa dibaca dari akunmu sendiri. Admin membuat akun dan bisa mereset password, tetapi tidak bisa membaca profil atau data tensi.",
      "Lupa password: hubungi admin untuk dibuatkan password sementara, lalu ganti saat masuk.",
    ],
  },
];

const PNPK = "PNPK Hipertensi Dewasa 2026";
const PERHI = "Konsensus PERHI 2021";
const INASH = "Panduan Hipertensi Resisten InaSH 2024";

export const RUJUKAN: readonly ClinicalTopic[] = [
  {
    id: "tentang-konsensus",
    title: "Tentang rujukan",
    body: [
      "Angka di TensiKami mengikuti PNPK Tata Laksana Hipertensi Dewasa 2026 dari Kementerian Kesehatan. PNPK adalah pedoman nasional bagi dokter dan fasilitas kesehatan, dan menjadi acuan utama aplikasi ini.",
      "Hal yang tidak dirinci PNPK diambil dari Konsensus Penatalaksanaan Hipertensi 2021 dari PERHI (Perhimpunan Dokter Hipertensi Indonesia). Ukuran manset diambil dari Panduan Hipertensi Resisten InaSH 2024. Jika sumber berbeda, PNPK didahulukan.",
    ],
    sources: [{ dokumen: PNPK, bab: "Diktum KEDUA", halaman: "2" }],
  },
  {
    id: "kategori",
    title: "Kategori tekanan darah",
    body: [
      "Chip kategori di tiap pengukuran memakai tabel ini. Yang menentukan adalah angka dengan kategori lebih tinggi, SYS atau DIA.",
      { table: "kategori" },
      "Meningkat berarti tekanan darah di atas normal, tetapi belum termasuk hipertensi. PNPK 2026 mengutip pedoman ESC 2024 yang menetapkan normal di bawah 120/70. Karena itu DIA 70 sampai 89 sudah masuk Meningkat: 115/75 termasuk Meningkat karena DIA-nya 75.",
      "Tabel ini klasifikasi untuk pengukuran di klinik. Satu kali ukur bukan diagnosis.",
    ],
    sources: [
      { dokumen: PNPK, bab: "Tabel 2", halaman: "9" },
      { dokumen: PNPK, bab: "Bab III D, derajat 1 dan 2", halaman: "28–29" },
    ],
  },
  {
    id: "tensi-rumah",
    title: "Tensi rumah 135/85",
    body: [
      "Tensi yang diukur di rumah biasanya lebih rendah dari tensi di klinik, jadi batasnya lain: rerata 135/85.",
      'Cara TensiKami menghitung rerata: hanya sesi pagi dan malam yang dihitung, dan rerata pagi serta malam juga ditampilkan terpisah. Pengukuran hari pertama di rentang itu dibuang. Sesi "Lainnya" tidak ikut dihitung.',
      `Rerata baru tampil jika ada data minimal 3 hari; dianjurkan 7 hari. Sebelum itu kartu menulis: ${HOME_BP_NOT_ENOUGH_TEXT}`,
      "Arti tiga status di kartu Rerata tensi rumah:",
      { list: Object.values(HOME_BP_STATUS_TEXT) },
      "Kenapa ukur di rumah penting: ada orang yang tensinya tinggi di klinik tetapi normal di rumah (white coat hypertension), dan sebaliknya, normal di klinik tetapi tinggi di rumah (masked hypertension). Catatan rumah membantu dokter melihat keduanya. TensiKami tidak menyimpulkan kamu mengalami salah satunya.",
    ],
    sources: [
      { dokumen: PNPK, bab: "Tabel 10", halaman: "22" },
      { dokumen: PNPK, bab: "Bab III C.4.a", halaman: "20–21" },
      { dokumen: PNPK, bab: "Bab III D.8.d", halaman: "55–56" },
    ],
  },
  {
    id: "cara-ukur",
    title: "Cara ukur yang benar",
    body: [
      "Checklist ini sama dengan panel Panduan ukur di halaman Catat.",
      { list: MEASUREMENT_STEPS },
      "Ukur 2 kali tiap sesi dengan jeda 1 menit.",
      "PNPK 2026 menyebut ukur pagi sebelum minum obat, sedangkan Konsensus PERHI 2021 menyebut sesudah. TensiKami tidak memilih salah satu. Catat saja urutannya supaya dokter bisa membandingkan.",
      "Pakai manset yang pas di lengan atas. Lingkar lengan atas lebih dari 32 cm butuh manset besar. Ukuran manset dewasa 12 × 26 cm, dan 12 × 40 cm untuk lengan besar. Manset yang terlalu kecil membuat hasil terlalu tinggi.",
      "Kalibrasi tensimeter tiap 6 sampai 12 bulan.",
      "Jika kamu punya gangguan irama jantung (misalnya fibrilasi atrium), hasil tensimeter digital bisa kurang akurat. Tanyakan ke dokter.",
    ],
    sources: [
      { dokumen: PNPK, bab: "Bab III C.3", halaman: "16–17" },
      { dokumen: PNPK, bab: "Bab III C.4.a", halaman: "20–21" },
      { dokumen: PERHI, bab: "Bab 5", halaman: "10–12" },
      { dokumen: INASH, bab: "Tabel 1", halaman: "8" },
    ],
  },
  {
    id: "gaya-hidup",
    title: "Gaya hidup",
    body: [
      {
        list: [
          "Garam kurang dari 5 g per hari, kira-kira 1 sendok teh. Garam juga ada di MSG, makanan kaleng dan awetan, serta daging olahan.",
          "Pola makan DASH: banyak sayur, buah, kacang, susu rendah lemak, ikan, dan unggas. Kurangi gula, minuman manis, daging merah, dan lemak jenuh.",
          "Jaga berat badan: IMT ideal 18,5 sampai 22,9. Lingkar pinggang di bawah 90 cm untuk laki-laki dan di bawah 80 cm untuk perempuan.",
          "Olahraga aerobik intensitas sedang 30 sampai 60 menit, 5 sampai 7 kali seminggu. Pekerjaan rumah seperti menyapu dan mengepel juga dihitung.",
          "Berhenti merokok.",
          "Batasi alkohol.",
        ],
      },
    ],
    sources: [
      { dokumen: PNPK, bab: "Bab III D.1–3", halaman: "24–29" },
      { dokumen: PNPK, bab: "Tabel 18", halaman: "34" },
      { dokumen: PERHI, bab: "Bab 11.1", halaman: "25–28" },
    ],
  },
  {
    id: "kapan-ke-dokter",
    title: "Kapan ke dokter",
    body: [
      "Bawa catatanmu ke dokter jika:",
      {
        list: [
          "Rerata tensi rumah 135/85 atau lebih.",
          "Tensi naik mendadak, padahal biasanya normal atau terkontrol.",
          "Usia di bawah 40 tahun dengan tensi di kategori Hipertensi derajat 2.",
          "Tensi di atas 140/90 selama 3 bulan berturut-turut.",
        ],
      },
      "Tensi 180/110 atau lebih memunculkan peringatan ini setelah disimpan:",
      IGD_WARNING_TEXT,
    ],
    sources: [
      { dokumen: PNPK, bab: "Tabel 3", halaman: "10" },
      { dokumen: PNPK, bab: "Bab III H", halaman: "86" },
      { dokumen: PNPK, bab: "Bab III D.8.b", halaman: "47–52" },
      { dokumen: PERHI, bab: "Bab 7", halaman: "14" },
    ],
  },
  {
    id: "batasan",
    title: "Yang tidak dibahas aplikasi",
    body: [
      "TensiKami mencatat dan merangkum angka. Aplikasi ini tidak membuat diagnosis, tidak membahas obat dan dosis, tidak menghitung risiko penyakit jantung, dan tidak membahas hipertensi resisten. Semua itu wewenang dokter.",
    ],
    sources: [
      { dokumen: PNPK, bab: "Tabel 5", halaman: "13" },
      { dokumen: PNPK, bab: "Tabel 17", halaman: "32" },
      { dokumen: PNPK, bab: "Bab III D.8.a", halaman: "44" },
    ],
  },
];

export const GUIDE_PARTS = [
  { id: "cara-pakai", title: "Cara pakai TensiKami", topics: CARA_PAKAI },
  { id: "konsensus", title: "Rujukan klinis", topics: RUJUKAN },
] as const;

// PRD §6 Panduan, verbatim.
export const PANDUAN_CLOSING =
  "TensiKami adalah alat bantu mencatat, bukan alat diagnosis. Keputusan pengobatan ada di dokter.";

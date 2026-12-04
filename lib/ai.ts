import { ageOn } from "@/lib/profile";

// Shared by the route, the Beranda card and Pengaturan; no server imports, so the card can use it.

export const AI_MIN_READINGS = 5;
export const AI_DAILY_LIMIT = 5;
// Per account, all profiles: the free Gemini quota is shared by every family (audit 1).
export const AI_ACCOUNT_DAILY_LIMIT = 15;
// Gemini terms: users 18 and over (R3). No birth date still may; the age is then sent as null.
export const AI_MIN_AGE = 18;

// PRD §6 and §13 US6, verbatim.
export const AI_LABEL =
  "Dibuat oleh AI (Gemini). Bukan diagnosis medis. Konsultasikan dengan dokter.";

// PRD §6 error state and §9 rate limit, verbatim; the rest is new text (log T7.4, T7.5).
export const AI_MESSAGES = {
  unavailable: "Analisis AI sedang tidak tersedia. Coba lagi nanti.",
  limit: "Batas analisis hari ini tercapai.",
  minor: "Analisis AI hanya untuk profil berumur 18 tahun ke atas.",
  consent: "Setujui pengiriman data ke Gemini dulu.",
  notFound: "Profil tidak ditemukan. Mungkin sudah dihapus.",
  invalid: "Permintaan tidak valid.",
};

export const notEnoughText = (count: number) =>
  `Analisis butuh minimal ${AI_MIN_READINGS} pengukuran. Saat ini: ${count}.`;

// Plan T7.5: the fields sent (PRD §9 Gemini input) and the free tier's use of content (D16).
export const AI_CONSENT_TEXT =
  "Analisis AI mengirim umur, jenis kelamin, tinggi, berat, IMT, dan daftar tensi beserta reratanya (waktu, SYS, DIA, nadi, detak tidak teratur) ke Google Gemini. Nama, tanggal lahir, dan catatan tidak dikirim. Gemini versi gratis dapat memakai data ini untuk meningkatkan produk Google.";

export const isMinor = (birthDate: string | null, today: string) =>
  birthDate !== null && ageOn(birthDate, today) < AI_MIN_AGE;

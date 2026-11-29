"use client";

import { useEffect, useRef } from "react";

// PRD §6 Panduan ukur, verbatim (PNPK 2026 Bab III C.3 sampai C.4, PERHI 2021 Bab 3 dan Bab 5).
const MEASUREMENT_STEPS = [
  "Duduk bersandar, kaki menapak, lengan di meja setinggi jantung.",
  "Istirahat 2 menit. Tidak kafein, rokok, atau olahraga 30 menit sebelumnya.",
  "Tidak menahan buang air. Manset langsung di kulit, tidak di atas baju.",
  "Tidak bicara dan tidak menyilangkan kaki.",
  "Pagi: 1 jam setelah bangun, sebelum sarapan. Malam: sebelum tidur.",
  'Jika minum obat tensi: centang "Saya minum obat tensi" di Opsi lanjutan, lalu pilih ukur sebelum atau sesudah minum obat.',
];

// Only a number, no account or profile data (plan T2.7).
const VISITS_KEY = "catat-visits";

export function MeasurementGuide() {
  const ref = useRef<HTMLDetailsElement>(null);

  // PRD §13 US2: open on the first 3 visits. The server renders it closed, the state from visit 4 on.
  // shortcut: React StrictMode runs this effect twice in dev, so dev counts 2 per visit; fine for production.
  useEffect(() => {
    let visits = 1;
    try {
      visits = (Number(localStorage.getItem(VISITS_KEY)) || 0) + 1;
      localStorage.setItem(VISITS_KEY, String(visits));
    } catch {
      // Storage blocked (private mode): treated as a first visit.
    }
    if (visits <= 3 && ref.current) ref.current.open = true;
  }, []);

  return (
    <details ref={ref} className="card p-0">
      <summary className="px-4 py-3 font-semibold sm:px-5">
        Panduan ukur
      </summary>
      <ul className="flex list-disc flex-col gap-2 pr-4 pb-4 pl-9 sm:pr-5 sm:pb-5 sm:pl-10">
        {MEASUREMENT_STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
    </details>
  );
}

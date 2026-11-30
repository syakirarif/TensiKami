"use client";

import { useEffect, useRef } from "react";
// One copy with Panduan #cara-ukur (US12).
import { MEASUREMENT_STEPS } from "@/lib/panduan-content";
import { GuideLink } from "@/components/panduan/guide-link";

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
      <ul className="flex list-disc flex-col gap-2 pr-4 pl-9 sm:pr-5 sm:pl-10">
        {MEASUREMENT_STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
      <p className="px-4 pb-2 sm:px-5 sm:pb-3">
        <GuideLink id="cara-ukur" topic="cara ukur yang benar" />
      </p>
    </details>
  );
}

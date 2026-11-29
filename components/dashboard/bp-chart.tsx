"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { BP_CATEGORY_LABELS, type BpCategory } from "@/lib/bp";

// One session (D8), rounded for display. date and time are already local to the account zone.
export type ChartPoint = {
  t: number;
  date: string;
  time: string;
  systolic: number;
  diastolic: number;
  pulse: number;
  count: number;
  category: BpCategory;
};

export const CHART_HEIGHT = 288;

// Recharts needs the browser for its size, so it loads after hydration behind a box of the same height.
const Plot = dynamic(() => import("@/components/dashboard/bp-chart-plot"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="rounded-md bg-bg"
      style={{ height: CHART_HEIGHT }}
    />
  ),
});

// Legend swatches match the plot: SYS solid text ink, DIA solid primary, PULSE dashed muted,
// the 135/85 lines dotted.
function Swatch({ color, dash }: { color: string; dash?: string }) {
  return (
    <svg width="24" height="8" aria-hidden="true" className="shrink-0">
      <line
        x1="0"
        y1="4"
        x2="24"
        y2="4"
        stroke={color}
        strokeWidth="2"
        strokeDasharray={dash}
      />
    </svg>
  );
}

export function BpChart({
  points,
  domain,
  timeZone,
  summary,
}: {
  points: ChartPoint[];
  domain: [number, number];
  timeZone: string;
  summary: string;
}) {
  const [showPulse, setShowPulse] = useState(false);
  const switchId = useId();
  return (
    <section className="card flex flex-col gap-4" aria-labelledby="grafik">
      <h2 id="grafik" className="text-title font-bold">
        Grafik tensi
      </h2>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-caption">
        <li className="flex items-center gap-2">
          <Swatch color="var(--text)" />
          SYS
        </li>
        <li className="flex items-center gap-2">
          <Swatch color="var(--primary)" />
          DIA
        </li>
        {showPulse && (
          <li className="flex items-center gap-2">
            <Swatch color="var(--text-muted)" dash="6 4" />
            PULSE
          </li>
        )}
        <li className="flex items-center gap-2">
          <Swatch color="var(--border-strong)" dash="2 4" />
          Batas tensi rumah (135/85)
        </li>
      </ul>
      <ul
        aria-label="Warna titik menurut kategori"
        className="flex flex-wrap gap-x-5 gap-y-1 text-caption"
      >
        {(Object.keys(BP_CATEGORY_LABELS) as BpCategory[]).map((category) => (
          <li key={category} className="flex items-center gap-2">
            <svg width="12" height="12" aria-hidden="true" className="shrink-0">
              <circle cx="6" cy="6" r="5" fill={`var(--cat-${category})`} />
            </svg>
            {BP_CATEGORY_LABELS[category]}
          </li>
        ))}
      </ul>
      <figure>
        <Plot
          points={points}
          domain={domain}
          timeZone={timeZone}
          showPulse={showPulse}
        />
        <figcaption className="mt-2 text-caption text-text-muted">
          {summary}
        </figcaption>
      </figure>
      <p className="text-caption text-text-muted">
        Tiap titik adalah satu sesi (pengukuran berjarak paling lama 10 menit).
        Warna titik mengikuti kategori; ketuk titik untuk melihat angkanya.
      </p>
      <div className="flex min-h-12 items-center gap-3">
        <Switch
          id={switchId}
          checked={showPulse}
          onCheckedChange={setShowPulse}
        />
        <label htmlFor={switchId}>Tampilkan nadi</label>
      </div>
    </section>
  );
}

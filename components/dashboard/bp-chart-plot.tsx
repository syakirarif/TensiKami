"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_HEIGHT, type ChartPoint } from "@/components/dashboard/bp-chart";
import { BP_CATEGORY_LABELS } from "@/lib/bp";

const TICK = { fill: "var(--text-muted)", fontSize: 15 };

// DESIGN.md bagian 5: the dot carries the category fill, a 2px surface ring keeps it apart from the line.
function CategoryDot(props: {
  cx?: number;
  cy?: number;
  index?: number;
  dataKey?: unknown;
  payload?: ChartPoint;
}) {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null || !payload) return null;
  return (
    <circle
      key={`${String(props.dataKey)}-${props.index}`}
      cx={cx}
      cy={cy}
      r={5}
      fill={`var(--cat-${payload.category})`}
      stroke="var(--surface)"
      strokeWidth={2}
    />
  );
}

// Names a line at its newest session, so the legend is not the only way to tell SYS from DIA.
function endLabel(name: string, last: number) {
  return function EndLabel(props: {
    x?: number | string;
    y?: number | string;
    index?: number;
  }) {
    if (props.index !== last || props.x == null || props.y == null) return null;
    return (
      <text
        x={Number(props.x)}
        y={Number(props.y) - 10}
        textAnchor="end"
        fontSize={13}
        fontWeight={600}
        fill="var(--text)"
      >
        {name}
      </text>
    );
  };
}

// Typed by the two fields it reads, so it fits Tooltip's content prop for any value type.
function SessionTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
}) {
  const point = payload?.[0]?.payload as ChartPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="flex flex-col rounded-md border-[1.5px] border-border-strong bg-surface px-3 py-2 text-caption shadow-dialog">
      <span className="font-semibold">
        {point.date}, {point.time}
      </span>
      <span className="font-semibold tabular-nums">
        {point.systolic}/{point.diastolic} mmHg
      </span>
      <span className="tabular-nums">{point.pulse} bpm</span>
      <span>{point.count} pengukuran</span>
      <span>{BP_CATEGORY_LABELS[point.category]}</span>
    </div>
  );
}

export default function BpChartPlot({
  points,
  domain,
  timeZone,
  showPulse,
}: {
  points: ChartPoint[];
  domain: [number, number];
  timeZone: string;
  showPulse: boolean;
}) {
  const day = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone,
  });
  // Four date ticks at local noon, first day to today, so the labels never collide at 360px.
  const DAY = 86_400_000;
  const days = Math.round((domain[1] - domain[0]) / DAY);
  const xTicks = [0, 1, 2, 3].map(
    (i) => domain[0] + Math.round((i * (days - 1)) / 3) * DAY + DAY / 2,
  );
  // The 135/85 lines always stay in view and get their own ticks.
  const values = points.flatMap((p) =>
    showPulse ? [p.systolic, p.diastolic, p.pulse] : [p.systolic, p.diastolic],
  );
  const low = Math.floor((Math.min(...values, 85) - 10) / 10) * 10;
  const high = Math.ceil((Math.max(...values, 135) + 10) / 10) * 10;
  return (
    <LineChart
      data={points}
      responsive
      style={{ width: "100%", height: CHART_HEIGHT }}
      margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
    >
      <CartesianGrid vertical={false} stroke="var(--divider)" />
      <XAxis
        dataKey="t"
        type="number"
        scale="time"
        domain={domain}
        ticks={xTicks}
        tickFormatter={(t: number) => day.format(t)}
        tick={TICK}
        stroke="var(--border-strong)"
      />
      {/* The legend names the 135/85 lines: an in-plot label would sit on the sessions near them. */}
      <YAxis
        width={40}
        tick={TICK}
        stroke="var(--border-strong)"
        domain={[low, high]}
        ticks={[low, 85, 135, high]}
      />
      <ReferenceLine
        y={135}
        stroke="var(--border-strong)"
        strokeDasharray="2 4"
      />
      <ReferenceLine
        y={85}
        stroke="var(--border-strong)"
        strokeDasharray="2 4"
      />
      <Tooltip content={SessionTooltip} isAnimationActive={false} />
      <Line
        dataKey="systolic"
        name="SYS"
        label={endLabel("SYS", points.length - 1)}
        stroke="var(--text)"
        strokeWidth={2}
        dot={CategoryDot}
        activeDot={{ r: 7, stroke: "var(--surface)", strokeWidth: 2 }}
        isAnimationActive={false}
      />
      <Line
        dataKey="diastolic"
        name="DIA"
        label={endLabel("DIA", points.length - 1)}
        stroke="var(--primary)"
        strokeWidth={2}
        dot={CategoryDot}
        activeDot={{ r: 7, stroke: "var(--surface)", strokeWidth: 2 }}
        isAnimationActive={false}
      />
      {showPulse && (
        <Line
          dataKey="pulse"
          name="PULSE"
          stroke="var(--text-muted)"
          strokeWidth={2}
          strokeDasharray="6 4"
          dot={false}
          isAnimationActive={false}
        />
      )}
    </LineChart>
  );
}

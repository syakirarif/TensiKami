// D18: the PDF chart's scale and points. recharts cannot render inside @react-pdf, so this pure
// function does the math once and ReportDocument only draws it. Same scale rules as the web chart.

export type ChartBox = {
  width: number;
  height: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
};

type Xy = { x: number; y: number };

const DAY = 86_400_000;
const HOME_LINES = [135, 85];

export function chartGeometry(
  points: { t: number; systolic: number; diastolic: number }[],
  domain: [number, number],
  box: ChartBox,
) {
  const values = points.flatMap((p) => [p.systolic, p.diastolic]);
  // The 135/85 lines always stay in view, with 10 mmHg of room around the data.
  const low = Math.floor((Math.min(...values, 85) - 10) / 10) * 10;
  const high = Math.ceil((Math.max(...values, 135) + 10) / 10) * 10;

  const right = box.width - box.right;
  const bottom = box.height - box.bottom;
  const x = (t: number) =>
    box.left + ((t - domain[0]) / (domain[1] - domain[0])) * (right - box.left);
  const y = (value: number) =>
    bottom - ((value - low) / (high - low)) * (bottom - box.top);

  // Up to four date ticks at local noon, first day to last, like the web chart. A range under
  // four days repeats days, so repeats are dropped.
  const days = Math.round((domain[1] - domain[0]) / DAY);
  const offsets = new Set(
    [0, 1, 2, 3].map((i) => Math.round((i * (days - 1)) / 3)),
  );
  const xTicks = [...offsets].map((offset) => {
    const t = domain[0] + offset * DAY + DAY / 2;
    return { t, x: x(t) };
  });

  return {
    low,
    high,
    xTicks,
    yTicks: [low, 85, 135, high].map((value) => ({ value, y: y(value) })),
    refLines: HOME_LINES.map((value) => ({ value, y: y(value) })),
    systolic: points.map((p): Xy => ({ x: x(p.t), y: y(p.systolic) })),
    diastolic: points.map((p): Xy => ({ x: x(p.t), y: y(p.diastolic) })),
  };
}

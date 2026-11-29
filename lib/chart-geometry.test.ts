import { describe, expect, test } from "vitest";
import { type ChartBox, chartGeometry } from "@/lib/chart-geometry";

const DAY = 86_400_000;
const start = Date.parse("2026-11-01T00:00:00+07:00");
const domain: [number, number] = [start, start + 7 * DAY];
const box: ChartBox = {
  width: 500,
  height: 200,
  top: 10,
  right: 10,
  bottom: 20,
  left: 30,
};

const point = (day: number, systolic: number, diastolic: number) => ({
  t: start + day * DAY + DAY / 3,
  systolic,
  diastolic,
});

function expectInside(xy: { x: number; y: number }) {
  expect(xy.x).toBeGreaterThanOrEqual(box.left);
  expect(xy.x).toBeLessThanOrEqual(box.width - box.right);
  expect(xy.y).toBeGreaterThanOrEqual(box.top);
  expect(xy.y).toBeLessThanOrEqual(box.height - box.bottom);
}

describe("chartGeometry", () => {
  test("the y scale keeps 135 and 85 in view when the data stays between them", () => {
    const g = chartGeometry(
      [point(1, 118, 95), point(2, 112, 90)],
      domain,
      box,
    );
    expect(g.low).toBeLessThanOrEqual(85);
    expect(g.high).toBeGreaterThanOrEqual(135);
    expect(g.yTicks.map((tick) => tick.value)).toEqual(
      expect.arrayContaining([85, 135]),
    );
    expect(g.refLines.map((line) => line.value)).toEqual([135, 85]);
  });

  test("high and low data stretch the scale and every point stays in the plot area", () => {
    const g = chartGeometry(
      [point(0, 210, 120), point(3, 140, 90), point(6, 95, 45)],
      [start, start + 7 * DAY],
      box,
    );
    expect(g.high).toBeGreaterThanOrEqual(210);
    expect(g.low).toBeLessThanOrEqual(45);
    for (const xy of [...g.systolic, ...g.diastolic]) expectInside(xy);
    for (const tick of [...g.yTicks, ...g.refLines])
      expectInside({ x: box.left, y: tick.y });
  });

  test("a higher value sits higher on the page, a later time further right", () => {
    const g = chartGeometry(
      [point(1, 150, 80), point(5, 130, 90)],
      domain,
      box,
    );
    expect(g.systolic[0].y).toBeLessThan(g.systolic[1].y);
    expect(g.diastolic[0].y).toBeGreaterThan(g.diastolic[1].y);
    expect(g.systolic[0].x).toBeLessThan(g.systolic[1].x);
  });

  test("points on the domain edges land on the plot edges", () => {
    const g = chartGeometry(
      [
        { t: domain[0], systolic: 120, diastolic: 80 },
        { t: domain[1], systolic: 120, diastolic: 80 },
      ],
      domain,
      box,
    );
    expect(g.systolic[0].x).toBe(box.left);
    expect(g.systolic[1].x).toBe(box.width - box.right);
  });

  test("no data still gives a finite scale with the reference lines and no points", () => {
    const g = chartGeometry([], domain, box);
    expect(g.systolic).toEqual([]);
    expect(g.diastolic).toEqual([]);
    expect(g.low).toBeLessThanOrEqual(85);
    expect(g.high).toBeGreaterThanOrEqual(135);
    for (const line of g.refLines) expect(Number.isFinite(line.y)).toBe(true);
    expect(g.xTicks).toHaveLength(4);
  });

  test("one point gives one finite point inside the area", () => {
    const g = chartGeometry([point(3, 128, 82)], domain, box);
    expect(g.systolic).toHaveLength(1);
    expectInside(g.systolic[0]);
    expectInside(g.diastolic[0]);
  });

  test("a one-day range has one date tick, not four copies", () => {
    const g = chartGeometry([], [start, start + DAY], box);
    expect(g.xTicks.map((tick) => tick.t)).toEqual([start + DAY / 2]);
  });

  test("x ticks fall at local noon of the first and last day", () => {
    const g = chartGeometry([], domain, box);
    expect(g.xTicks[0].t).toBe(start + DAY / 2);
    expect(g.xTicks.at(-1)!.t).toBe(start + 6 * DAY + DAY / 2);
    for (const tick of g.xTicks) expectInside({ x: tick.x, y: box.top });
  });
});

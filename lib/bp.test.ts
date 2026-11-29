import { describe, expect, it } from "vitest";
import {
  bigSystolicGap,
  type BpReading,
  bpCategory,
  defaultPeriod,
  homeBp,
  homeBpStatus,
  isVeryHigh,
  type Period,
  readingStats,
  systolicTrend,
  toSessions,
} from "@/lib/bp";

describe("bpCategory (PNPK 2026, D31, worse of SYS and DIA)", () => {
  it.each([
    [119, 69, "normal"],
    [120, 60, "meningkat"],
    [110, 70, "meningkat"],
    [139, 89, "meningkat"],
    [140, 70, "derajat-1"],
    [135, 90, "derajat-1"],
    [160, 90, "derajat-2"],
    [150, 100, "derajat-2"],
  ])("%i/%i is %s", (systolic, diastolic, category) => {
    expect(bpCategory(systolic, diastolic)).toBe(category);
  });
});

describe("isVeryHigh (>= 180 or >= 110)", () => {
  it.each([
    [179, 109, false],
    [180, 90, true],
    [120, 110, true],
  ])("%i/%i is %s", (systolic, diastolic, expected) => {
    expect(isVeryHigh(systolic, diastolic)).toBe(expected);
  });
});

describe("defaultPeriod (local hour of measurement)", () => {
  it.each([
    ["02.59", 2, "malam"],
    ["03.00", 3, "pagi"],
    ["11.59", 11, "pagi"],
    ["12.00", 12, "lainnya"],
    ["16.59", 16, "lainnya"],
    ["17.00", 17, "malam"],
    ["00.00", 0, "malam"],
    ["23.59", 23, "malam"],
  ])("%s (hour %i) is %s", (_label, hour, period) => {
    expect(defaultPeriod(hour)).toBe(period);
  });
});

// 2026-11-20 00:00 WIB is 2026-11-19T17:00Z. at(day, "HH:mm") is wall time in Asia/Jakarta.
const at = (day: number, time: string) =>
  new Date(
    `2026-11-${String(day).padStart(2, "0")}T${time}:00+07:00`,
  ).toISOString();
const reading = (
  measuredAt: string,
  systolic: number,
  diastolic: number,
  period: Period = "pagi",
  pulse = 70,
): BpReading => ({ measuredAt, systolic, diastolic, pulse, period });

describe("toSessions (D8: within 10 minutes of the first reading)", () => {
  it("10 minutes apart is one session with the mean values", () => {
    const sessions = toSessions([
      reading(at(20, "06:10"), 130, 80, "pagi", 70),
      reading(at(20, "06:00"), 120, 85, "pagi", 60),
    ]);
    expect(sessions).toEqual([
      {
        measuredAt: at(20, "06:00"),
        systolic: 125,
        diastolic: 82.5,
        pulse: 65,
        period: "pagi",
        count: 2,
      },
    ]);
  });

  it("11 minutes apart is two sessions", () => {
    expect(
      toSessions([
        reading(at(20, "06:00"), 120, 80),
        reading(at(20, "06:11"), 130, 80),
      ]),
    ).toHaveLength(2);
  });

  it("counts from the first reading, not the previous one", () => {
    const sessions = toSessions([
      reading(at(20, "06:00"), 120, 80),
      reading(at(20, "06:06"), 120, 80),
      reading(at(20, "06:12"), 120, 80),
    ]);
    expect(sessions.map((s) => s.count)).toEqual([2, 1]);
  });

  it("takes the period of the first reading", () => {
    const [session] = toSessions([
      reading(at(20, "11:55"), 120, 80, "pagi"),
      reading(at(20, "12:01"), 120, 80, "lainnya"),
    ]);
    expect(session.period).toBe("pagi");
  });
});

describe("homeBpStatus (D31)", () => {
  it.each([
    [119, 69, "normal"],
    [120, 60, "meningkat"],
    [110, 70, "meningkat"],
    [134, 84, "meningkat"],
    [135, 70, "di-atas-batas"],
    [120, 85, "di-atas-batas"],
  ])("%i/%i is %s", (systolic, diastolic, status) => {
    expect(homeBpStatus(systolic, diastolic)).toBe(status);
  });
});

describe("homeBp (D9: first day dropped, pagi and malam only, 3 days)", () => {
  const TZ = "Asia/Jakarta";
  // Day 20 is the first day and is dropped whatever its values.
  const firstDay = [reading(at(20, "06:00"), 200, 120, "pagi")];
  const day = (n: number, systolic = 130, diastolic = 80) => [
    reading(at(n, "06:00"), systolic, diastolic, "pagi"),
    reading(at(n, "21:00"), systolic - 10, diastolic - 10, "malam"),
  ];
  const sessions = (readings: BpReading[]) => toSessions(readings);

  it("2 days after the first day is not enough", () => {
    expect(homeBp(sessions([...firstDay, ...day(21), ...day(22)]), TZ)).toEqual(
      { enough: false, days: 2 },
    );
  });

  it("3 days after the first day is enough, and the first day is not in the mean", () => {
    expect(
      homeBp(sessions([...firstDay, ...day(21), ...day(22), ...day(23)]), TZ),
    ).toEqual({
      enough: true,
      days: 3,
      sessions: 6,
      morning: { systolic: 130, diastolic: 80 },
      evening: { systolic: 120, diastolic: 70 },
      combined: { systolic: 125, diastolic: 75 },
      status: "meningkat",
    });
  });

  it("lainnya sessions are not counted, as days or in the mean", () => {
    const lainnya = [22, 23, 24].map((n) =>
      reading(at(n, "14:00"), 180, 110, "lainnya"),
    );
    expect(homeBp(sessions([...firstDay, ...day(21), ...lainnya]), TZ)).toEqual(
      { enough: false, days: 1 },
    );
  });

  it("the first day is the local date in the account zone", () => {
    // 23:30 WIB on the 20th is still the 20th in Jakarta, the 21st in Makassar (UTC+8).
    const late = [reading(at(20, "23:30"), 130, 80, "malam")];
    const rest = [...day(21), ...day(22), ...day(23)];
    expect(homeBp(sessions([...late, ...rest]), TZ)).toMatchObject({
      days: 3,
    });
    expect(homeBp(sessions([...late, ...rest]), "Asia/Makassar")).toMatchObject(
      { days: 2 },
    );
  });

  it("rounds the mean half up, and the status reads the rounded value", () => {
    // Morning 134 and 135 average 134.5, shown as 135, so the status is above the line.
    const readings = [
      ...firstDay,
      reading(at(21, "06:00"), 134, 70, "pagi"),
      reading(at(22, "06:00"), 135, 70, "pagi"),
      reading(at(23, "06:00"), 134, 70, "pagi"),
      reading(at(24, "06:00"), 135, 70, "pagi"),
    ];
    expect(homeBp(sessions(readings), TZ)).toMatchObject({
      morning: { systolic: 135, diastolic: 70 },
      evening: null,
      combined: { systolic: 135, diastolic: 70 },
      status: "di-atas-batas",
    });
  });

  it("no readings is not enough", () => {
    expect(homeBp([], TZ)).toEqual({ enough: false, days: 0 });
  });
});

describe("readingStats", () => {
  it("gives min, max, count, mean pulse and mean pulse pressure", () => {
    expect(
      readingStats([
        reading(at(20, "06:00"), 120, 80, "pagi", 60),
        reading(at(20, "06:01"), 141, 75, "pagi", 71),
        reading(at(21, "06:00"), 110, 90, "pagi", 65),
      ]),
    ).toEqual({
      count: 3,
      systolic: { min: 110, max: 141 },
      diastolic: { min: 75, max: 90 },
      pulse: 65,
      // (40 + 66 + 20) / 3 = 42
      pulsePressure: 42,
    });
  });

  it("is null without readings", () => {
    expect(readingStats([])).toBeNull();
  });
});

describe("bigSystolicGap (> 10 mmHg within a session)", () => {
  it.each([
    [120, 130, false],
    [120, 131, true],
    [131, 120, true],
  ])("%i then %i is %s", (previous, current, expected) => {
    expect(bigSystolicGap(previous, current)).toBe(expected);
  });
});

describe("systolicTrend (first half vs second half of the sessions, 5 mmHg)", () => {
  const sessionsOf = (values: number[]) =>
    toSessions(values.map((sys, i) => reading(at(20 + i, "06:00"), sys, 70)));

  it.each([
    [[120, 124, 125, 125], "stabil"],
    [[120, 120, 125, 126], "naik"],
    [[130, 130, 125, 124], "turun"],
    [[120, 140, 122], "stabil"],
  ])("%j is %s", (values, trend) => {
    expect(systolicTrend(sessionsOf(values))).toBe(trend);
  });

  it("needs at least 2 sessions", () => {
    expect(systolicTrend(sessionsOf([120]))).toBeNull();
  });
});

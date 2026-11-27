import { describe, expect, test } from "vitest";
import { parseRange, rangeBounds } from "@/lib/range";

describe("parseRange", () => {
  test.each([
    [{}, { kind: "days", days: 30 }],
    [{ range: "7" }, { kind: "days", days: 7 }],
    [{ range: "90" }, { kind: "days", days: 90 }],
    [{ range: "all" }, { kind: "all" }],
    [{ range: "14" }, { kind: "days", days: 30 }],
    [{ range: ["7", "90"] }, { kind: "days", days: 30 }],
    [
      { from: "2026-11-01", to: "2026-11-05" },
      { kind: "custom", from: "2026-11-01", to: "2026-11-05" },
    ],
    [
      { from: "2026-11-05", to: "2026-11-01" },
      { kind: "days", days: 30 },
    ],
    [
      { from: "2026-02-30", to: "2026-03-01" },
      { kind: "days", days: 30 },
    ],
    [
      { from: "kemarin", to: "2026-03-01" },
      { kind: "days", days: 30 },
    ],
  ])("%j", (params, expected) => {
    expect(parseRange(params)).toEqual(expected);
  });
});

describe("rangeBounds", () => {
  // 2026-11-28 01:00 in Jakarta (UTC+7) is still 2026-11-27 in UTC.
  const now = new Date("2026-11-27T18:00:00Z");

  test("7 days ends at the end of today in the account zone", () => {
    expect(rangeBounds({ kind: "days", days: 7 }, "Asia/Jakarta", now)).toEqual(
      {
        gte: "2026-11-21T17:00:00.000Z",
        lt: "2026-11-28T17:00:00.000Z",
      },
    );
  });

  test("custom dates are inclusive local days", () => {
    expect(
      rangeBounds(
        { kind: "custom", from: "2026-11-01", to: "2026-11-01" },
        "Asia/Jakarta",
      ),
    ).toEqual({
      gte: "2026-10-31T17:00:00.000Z",
      lt: "2026-11-01T17:00:00.000Z",
    });
  });

  test("all has no bounds", () => {
    expect(rangeBounds({ kind: "all" }, "Asia/Jakarta")).toEqual({});
  });
});

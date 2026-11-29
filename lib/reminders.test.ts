import { describe, expect, test } from "vitest";
import { dueDate } from "@/lib/reminders";

const JKT = "Asia/Jakarta"; // UTC+7, no DST
const every = [0, 1, 2, 3, 4, 5, 6];
// 2026-11-29 is a Sunday (0).
const at = (local: string) => new Date(`${local}:00+07:00`);

describe("dueDate: 10 minute window", () => {
  const reminder = {
    time_local: "06:00",
    days_of_week: every,
    last_sent_date: null,
  };

  test.each([
    ["2026-11-29T06:00", "2026-11-29"],
    ["2026-11-29T06:09", "2026-11-29"],
    ["2026-11-29T05:59", null],
    // (now - 10 min, now]: exactly 10 minutes late is out.
    ["2026-11-29T06:10", null],
  ])("now %s gives %s", (now, expected) => {
    expect(dueDate(reminder, JKT, at(now))).toBe(expected);
  });
});

describe("dueDate: day change", () => {
  const reminder = {
    time_local: "23:55",
    days_of_week: every,
    last_sent_date: null,
  };

  test("a 23:55 reminder is still due at 00:03 the next day, for yesterday's date", () => {
    expect(dueDate(reminder, JKT, at("2026-11-30T00:03"))).toBe("2026-11-29");
  });

  test("Asia/Makassar (UTC+8): 06:00 WITA is 05:00 WIB", () => {
    const pagi = { ...reminder, time_local: "06:00" };
    expect(dueDate(pagi, "Asia/Makassar", at("2026-11-29T05:00"))).toBe(
      "2026-11-29",
    );
    expect(dueDate(pagi, "Asia/Makassar", at("2026-11-29T06:00"))).toBeNull();
  });

  test("the account zone decides the date, not UTC", () => {
    // 2026-11-29 23:58 in Jakarta is 16:58 UTC on the same day; in Tokyo it is already 01:58 on the 30th.
    const now = at("2026-11-29T23:58");
    expect(dueDate(reminder, JKT, now)).toBe("2026-11-29");
    expect(
      dueDate({ ...reminder, time_local: "01:55" }, "Asia/Tokyo", now),
    ).toBe("2026-11-30");
  });
});

describe("dueDate: days of week and last sent date", () => {
  test("only on the listed days", () => {
    const now = at("2026-11-29T06:01"); // Sunday
    expect(
      dueDate(
        { time_local: "06:00", days_of_week: [0], last_sent_date: null },
        JKT,
        now,
      ),
    ).toBe("2026-11-29");
    expect(
      dueDate(
        {
          time_local: "06:00",
          days_of_week: [1, 2, 3, 4, 5, 6],
          last_sent_date: null,
        },
        JKT,
        now,
      ),
    ).toBeNull();
  });

  test("the day check uses the schedule's date across midnight", () => {
    // Scheduled Sunday 23:55, checked Monday 00:03: Sunday must be listed, Monday does not matter.
    const now = at("2026-11-30T00:03");
    expect(
      dueDate(
        { time_local: "23:55", days_of_week: [0], last_sent_date: null },
        JKT,
        now,
      ),
    ).toBe("2026-11-29");
    expect(
      dueDate(
        { time_local: "23:55", days_of_week: [1], last_sent_date: null },
        JKT,
        now,
      ),
    ).toBeNull();
  });

  test("not again once sent for that date", () => {
    const now = at("2026-11-29T06:01");
    expect(
      dueDate(
        {
          time_local: "06:00",
          days_of_week: every,
          last_sent_date: "2026-11-29",
        },
        JKT,
        now,
      ),
    ).toBeNull();
    expect(
      dueDate(
        {
          time_local: "06:00",
          days_of_week: every,
          last_sent_date: "2026-11-28",
        },
        JKT,
        now,
      ),
    ).toBe("2026-11-29");
  });
});

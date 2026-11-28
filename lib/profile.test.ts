import { describe, expect, it } from "vitest";
import {
  ageOn,
  bmi,
  bmiLabel,
  formatDecimal,
  isProfileComplete,
  nicknameFromFullName,
  parseDecimal,
  pickActiveProfile,
  todayIn,
} from "@/lib/profile";

describe("ageOn", () => {
  it("the day before the birthday is still the old age", () => {
    expect(ageOn("1990-06-15", "2026-06-14")).toBe(35);
  });
  it("the birthday itself adds a year", () => {
    expect(ageOn("1990-06-15", "2026-06-15")).toBe(36);
  });
  it("29 February counts from 1 March in a non-leap year", () => {
    expect(ageOn("2000-02-29", "2027-02-28")).toBe(26);
    expect(ageOn("2000-02-29", "2027-03-01")).toBe(27);
    expect(ageOn("2000-02-29", "2028-02-29")).toBe(28);
  });
  it("born today is 0", () => {
    expect(ageOn("2026-11-28", "2026-11-28")).toBe(0);
  });
});

describe("bmi", () => {
  it("170 cm and 65 kg is 22,5", () => {
    expect(bmi(170, 65)).toBe(22.5);
  });
  it("rounds to one decimal", () => {
    expect(bmi(160, 70)).toBe(27.3);
  });
});

describe("bmiLabel", () => {
  it.each([
    [18.4, "Di bawah ideal"],
    [18.5, "Ideal"],
    [22.9, "Ideal"],
    [23.0, "Di atas ideal"],
    [25.0, "Di atas ideal"],
    [25.1, "Obesitas"],
  ])("%s is %s", (value, label) => {
    expect(bmiLabel(value)).toBe(label);
  });
});

describe("nicknameFromFullName", () => {
  it("takes the first word", () => {
    expect(nicknameFromFullName("  Siti   Aminah ")).toBe("Siti");
  });
  it("empty stays empty", () => {
    expect(nicknameFromFullName("   ")).toBe("");
  });
  it("keeps within 30 characters", () => {
    expect(nicknameFromFullName("A".repeat(40))).toHaveLength(30);
  });
});

describe("parseDecimal", () => {
  it("accepts a comma or a dot", () => {
    expect(parseDecimal("170,5")).toBe(170.5);
    expect(parseDecimal("170.5")).toBe(170.5);
    expect(parseDecimal(" 65 ")).toBe(65);
  });
  it("rejects more than one decimal and junk", () => {
    expect(parseDecimal("170,55")).toBeNull();
    expect(parseDecimal("1e2")).toBeNull();
    expect(parseDecimal("12a")).toBeNull();
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal(",5")).toBeNull();
  });
});

it("formatDecimal writes a comma", () => {
  expect(formatDecimal(22.5)).toBe("22,5");
  expect(formatDecimal(170)).toBe("170");
});

it("isProfileComplete needs sex, birth date, height and weight", () => {
  const full = {
    sex: "L",
    birth_date: "1990-01-01",
    height_cm: 170,
    weight_kg: 65,
  };
  expect(isProfileComplete(full)).toBe(true);
  expect(isProfileComplete({ ...full, weight_kg: null })).toBe(false);
  expect(isProfileComplete({ ...full, sex: null })).toBe(false);
});

describe("pickActiveProfile", () => {
  const profiles = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("?p= wins, then the cookie, then the first", () => {
    expect(pickActiveProfile(profiles, { p: "b", lastProfile: "c" })?.id).toBe(
      "b",
    );
    expect(pickActiveProfile(profiles, { p: "x", lastProfile: "c" })?.id).toBe(
      "c",
    );
    expect(pickActiveProfile(profiles, { lastProfile: "x" })?.id).toBe("a");
  });
  it("a repeated ?p= is ignored", () => {
    expect(pickActiveProfile(profiles, { p: ["b", "c"] })?.id).toBe("a");
  });
});

it("todayIn uses the account zone", () => {
  // 17:30 UTC is already the next day in Jakarta (UTC+7).
  const now = new Date("2026-11-27T17:30:00Z");
  expect(todayIn("Asia/Jakarta", now)).toBe("2026-11-28");
  expect(todayIn("UTC", now)).toBe("2026-11-27");
});

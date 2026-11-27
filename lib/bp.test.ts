import { describe, expect, it } from "vitest";
import { bpCategory, defaultPeriod, isVeryHigh } from "@/lib/bp";

describe("bpCategory (PERHI 2021 Tabel 1, worse of SYS and DIA)", () => {
  it.each([
    [129, 84, "normal"],
    [130, 80, "normal-tinggi"],
    [120, 85, "normal-tinggi"],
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

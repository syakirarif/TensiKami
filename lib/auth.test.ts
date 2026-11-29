import { describe, expect, it } from "vitest";
import {
  isSameOrigin,
  normalizeUsername,
  safeNext,
  toSyntheticEmail,
} from "@/lib/auth";
import { loginSchema } from "@/lib/schemas";

describe("normalizeUsername", () => {
  it("trims and lowercases", () => {
    expect(normalizeUsername("  Budi_01 ")).toBe("budi_01");
  });
});

describe("loginSchema", () => {
  it("accepts a normalized valid username", () => {
    const result = loginSchema.safeParse({
      username: " Budi_01 ",
      password: "x",
    });
    expect(result.success && result.data.username).toBe("budi_01");
  });

  it.each(["ab", "a".repeat(21), "budi-01", "budi 01", "búdi"])(
    "rejects username %j",
    (username) => {
      expect(loginSchema.safeParse({ username, password: "x" }).success).toBe(
        false,
      );
    },
  );

  it("accepts 3 and 20 characters", () => {
    for (const username of ["abc", "a".repeat(20)])
      expect(loginSchema.safeParse({ username, password: "x" }).success).toBe(
        true,
      );
  });

  it("requires a password with an Indonesian message", () => {
    const result = loginSchema.safeParse({ username: "budi", password: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Isi password.");
  });

  it("requires a username with an Indonesian message", () => {
    const result = loginSchema.safeParse({ username: "  ", password: "x" });
    expect(result.error?.issues[0].message).toBe("Isi username.");
  });
});

describe("toSyntheticEmail", () => {
  it("maps a username to the configured domain", () => {
    expect(toSyntheticEmail("budi_01", "tensikami.invalid")).toBe(
      "budi_01@tensikami.invalid",
    );
  });
});

describe("safeNext", () => {
  it.each(["/riwayat", "/akun?tab=1", "/riwayat#x"])("keeps %j", (next) => {
    expect(safeNext(next)).toBe(next);
  });

  it.each([
    null,
    "",
    "riwayat",
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "/\t/evil.com",
    "javascript:alert(1)",
  ])("falls back to / for %j", (next) => {
    expect(safeNext(next)).toBe("/");
  });
});

describe("isSameOrigin", () => {
  const headers = (origin?: string) =>
    new Headers({
      host: "tensikami.vercel.app",
      ...(origin ? { origin } : {}),
    });
  it.each([
    ["https://tensikami.vercel.app", true],
    ["https://evil.example", false],
    ["https://tensikami.vercel.app.evil.example", false],
    ["null", false],
    [undefined, false],
  ])("origin %s gives %s", (origin, expected) => {
    expect(isSameOrigin(headers(origin))).toBe(expected);
  });
});

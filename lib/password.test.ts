import { describe, expect, it } from "vitest";
import { isCommonPassword } from "@/lib/password";
import {
  adminCreateUserSchema,
  adminResetPasswordSchema,
  changePasswordSchema,
} from "@/lib/schemas";

function errorsOf(result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) {
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [
      issue.path.join("."),
      issue.message,
    ]),
  );
}

describe("isCommonPassword (D21)", () => {
  it("finds the first, a middle and the last of the 3000 lines", () => {
    expect(isCommonPassword("password")).toBe(true);
    expect(isCommonPassword("qwerty")).toBe(true);
    expect(isCommonPassword("741852")).toBe(true);
  });

  it("stops at line 3000 of the source", () => {
    expect(isCommonPassword("catman")).toBe(false);
  });

  it("ignores case", () => {
    expect(isCommonPassword("PassWord")).toBe(true);
    expect(isCommonPassword("QWERTY")).toBe(true);
  });

  it("skips the source line and lets an uncommon password through", () => {
    expect(isCommonPassword("# Source")).toBe(false);
    expect(isCommonPassword("tensi-kami-pagi-7")).toBe(false);
    expect(isCommonPassword("")).toBe(false);
  });
});

describe("changePasswordSchema (US10)", () => {
  const valid = {
    current: "lama-123x",
    next: "baru-456y",
    confirm: "baru-456y",
  };

  it("accepts a new password of 8 or more that differs and is confirmed", () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
    expect(
      changePasswordSchema.safeParse({
        ...valid,
        next: "12345a78",
        confirm: "12345a78",
      }).success,
    ).toBe(true);
  });

  it("refuses fewer than 8 characters", () => {
    const result = changePasswordSchema.safeParse({
      ...valid,
      next: "1234567",
      confirm: "1234567",
    });
    expect(errorsOf(result).next).toBe("Password minimal 8 karakter.");
  });

  it("refuses more than 72 characters, the Supabase Auth limit", () => {
    const long = "a".repeat(73);
    const result = changePasswordSchema.safeParse({
      ...valid,
      next: long,
      confirm: long,
    });
    expect(errorsOf(result).next).toBe("Password maksimal 72 karakter.");
  });

  it("refuses the old password as the new one", () => {
    const result = changePasswordSchema.safeParse({
      current: "sama-1234",
      next: "sama-1234",
      confirm: "sama-1234",
    });
    expect(errorsOf(result).next).toBe(
      "Password baru harus berbeda dari password lama.",
    );
  });

  it("refuses a confirmation that does not match", () => {
    const result = changePasswordSchema.safeParse({
      ...valid,
      confirm: "baru-456z",
    });
    expect(errorsOf(result).confirm).toBe("Konfirmasi password tidak sama.");
  });

  it("asks for the old password", () => {
    const result = changePasswordSchema.safeParse({ ...valid, current: "" });
    expect(errorsOf(result).current).toBe("Isi password lama.");
  });
});

describe("admin schemas (US11)", () => {
  it("normalizes the username and checks the pattern", () => {
    const ok = adminCreateUserSchema.safeParse({
      username: " Siti_2 ",
      displayName: " Siti ",
      tempPassword: "sementara-1",
    });
    expect(ok.data).toEqual({
      username: "siti_2",
      displayName: "Siti",
      tempPassword: "sementara-1",
    });

    for (const username of ["ab", "a".repeat(21), "siti-2", "siti 2"]) {
      const result = adminCreateUserSchema.safeParse({
        username,
        displayName: "Siti",
        tempPassword: "sementara-1",
      });
      expect(errorsOf(result).username).toBe(
        "Username 3 sampai 20 karakter: huruf kecil, angka, atau _.",
      );
    }
  });

  it("asks for a display name of at most 30 characters", () => {
    const base = { username: "siti", tempPassword: "sementara-1" };
    expect(
      errorsOf(adminCreateUserSchema.safeParse({ ...base, displayName: " " }))
        .displayName,
    ).toBe("Isi nama tampilan.");
    expect(
      errorsOf(
        adminCreateUserSchema.safeParse({
          ...base,
          displayName: "a".repeat(31),
        }),
      ).displayName,
    ).toBe("Nama tampilan maksimal 30 karakter.");
  });

  it("refuses a temporary password under 8 characters", () => {
    expect(
      errorsOf(
        adminCreateUserSchema.safeParse({
          username: "siti",
          displayName: "Siti",
          tempPassword: "1234567",
        }),
      ).tempPassword,
    ).toBe("Password minimal 8 karakter.");
    expect(
      errorsOf(
        adminResetPasswordSchema.safeParse({
          userId: "6f1c2b9e-4d3a-4f5b-9c8d-7e6f5a4b3c2d",
          tempPassword: "1234567",
        }),
      ).tempPassword,
    ).toBe("Password minimal 8 karakter.");
  });
});

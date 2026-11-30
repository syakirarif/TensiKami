import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { changePassword, PASSWORD_ERRORS } from "@/lib/data/auth";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
  type TestUser,
} from "./helpers";

const freshClient = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

async function canSignIn(user: TestUser, password: string) {
  const { error } = await freshClient().auth.signInWithPassword({
    email: user.email,
    password,
  });
  return !error;
}

async function mustChange(user: TestUser) {
  const { data } = await adminClient()
    .from("app_users")
    .select("must_change_password")
    .eq("id", user.id)
    .single()
    .throwOnError();
  return data.must_change_password;
}

const users: TestUser[] = [];
let user: TestUser;

beforeEach(async () => {
  user = await createTestUser("gantipw", { mustChangePassword: true });
  users.push(user);
});

afterAll(async () => {
  for (const each of users) await deleteTestUser(each);
});

describe("changePassword (T8.2)", () => {
  test("the right old password changes it and clears must_change_password", async () => {
    const session = await clientAs(user);
    const result = await changePassword(session, freshClient(), adminClient(), {
      current: user.password,
      next: "tensi-baru-2026",
    });
    expect(result).toEqual({ ok: true });
    expect(await mustChange(user)).toBe(false);
    expect(await canSignIn(user, "tensi-baru-2026")).toBe(true);
    expect(await canSignIn(user, user.password)).toBe(false);
  });

  test("the session that changed it stays signed in", async () => {
    const session = await clientAs(user);
    await changePassword(session, freshClient(), adminClient(), {
      current: user.password,
      next: "tensi-baru-2026",
    });
    const { data, error } = await session.auth.getUser();
    expect(error).toBeNull();
    expect(data.user?.id).toBe(user.id);
  });

  test("a wrong old password is refused and nothing changes", async () => {
    const result = await changePassword(
      await clientAs(user),
      freshClient(),
      adminClient(),
      { current: "salah-sekali", next: "tensi-baru-2026" },
    );
    expect(result).toEqual({ error: "Password lama salah." });
    expect(PASSWORD_ERRORS.wrongCurrent).toBe("Password lama salah.");
    expect(await mustChange(user)).toBe(true);
    expect(await canSignIn(user, user.password)).toBe(true);
  });

  test("a common password is refused, in any case, before the old one is checked", async () => {
    for (const next of ["password1", "PASSWORD1"]) {
      const result = await changePassword(
        await clientAs(user),
        freshClient(),
        adminClient(),
        { current: user.password, next },
      );
      expect(result).toEqual({ error: PASSWORD_ERRORS.common });
    }
    expect(await mustChange(user)).toBe(true);
    expect(await canSignIn(user, user.password)).toBe(true);
  });

  test("the sixth wrong old password in 15 minutes is throttled", async () => {
    const session = await clientAs(user);
    const attempt = (current: string) =>
      changePassword(session, freshClient(), adminClient(), {
        current,
        next: "tensi-baru-2026",
      });
    for (let i = 0; i < 5; i++)
      expect(await attempt("salah-sekali")).toEqual({
        error: PASSWORD_ERRORS.wrongCurrent,
      });
    // Even the right password waits: otherwise guessing continues unhindered.
    expect(await attempt(user.password)).toEqual({
      error: PASSWORD_ERRORS.throttled,
    });
    expect(await canSignIn(user, user.password)).toBe(true);
  });

  test("without a session it throws", async () => {
    await expect(
      changePassword(freshClient(), freshClient(), adminClient(), {
        current: user.password,
        next: "tensi-baru-2026",
      }),
    ).rejects.toThrow("no session");
  });
});

import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
  ADMIN_ERRORS,
  createUser,
  isAdmin,
  listUsers,
  resetPassword,
  setActive,
} from "@/lib/data/admin";
import { LOGIN_ERRORS, signInWithThrottle } from "@/lib/data/auth";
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

const login = (username: string, password: string) =>
  signInWithThrottle(freshClient(), adminClient(), { username, password });

const users: TestUser[] = [];
const createdIds: string[] = [];
let adminUser: TestUser;
let plain: TestUser;

beforeAll(async () => {
  adminUser = await createTestUser("admin");
  plain = await createTestUser("biasa");
  users.push(adminUser, plain);
  await adminClient()
    .from("app_users")
    .update({ role: "admin" })
    .eq("id", adminUser.id)
    .throwOnError();
});

afterAll(async () => {
  for (const user of users) await deleteTestUser(user);
  for (const id of createdIds) await adminClient().auth.admin.deleteUser(id);
});

async function appUser(username: string) {
  const { data } = await adminClient()
    .from("app_users")
    .select("id, role, must_change_password, is_active, display_name")
    .eq("username", username)
    .maybeSingle()
    .throwOnError();
  if (data && !createdIds.includes(data.id)) createdIds.push(data.id);
  return data;
}

const newName = () => `baru_${randomBytes(3).toString("hex")}`;

describe("isAdmin (T8.4)", () => {
  test("only an active admin is admin", async () => {
    expect(await isAdmin(await clientAs(adminUser))).toBe(true);
    expect(await isAdmin(await clientAs(plain))).toBe(false);
    // Migration 0001 revokes is_admin() from anon; requireAdmin checks the session first.
    await expect(isAdmin(freshClient())).rejects.toThrow(
      "permission denied for function is_admin",
    );
  });

  test("an admin who is set inactive stops being admin", async () => {
    const other = await createTestUser("admin2");
    users.push(other);
    await adminClient()
      .from("app_users")
      .update({ role: "admin" })
      .eq("id", other.id)
      .throwOnError();
    const session = await clientAs(other);
    await adminClient()
      .from("app_users")
      .update({ is_active: false })
      .eq("id", other.id)
      .throwOnError();
    expect(await isAdmin(session)).toBe(false);
  });

  test("a user cannot give themselves the role or clear the flags", async () => {
    const session = await clientAs(plain);
    for (const column of ["role", "is_active", "must_change_password"]) {
      const value = column === "role" ? "admin" : true;
      const { error } = await session
        .from("app_users")
        .update({ [column]: value })
        .eq("id", plain.id);
      expect(error?.code).toBe("42501");
    }
  });
});

describe("listUsers", () => {
  test("an admin sees every account; a user sees only their own", async () => {
    const asAdmin = await listUsers(await clientAs(adminUser));
    expect(asAdmin.map((user) => user.id)).toEqual(
      expect.arrayContaining([adminUser.id, plain.id]),
    );
    expect(Object.keys(asAdmin[0]).sort()).toEqual([
      "display_name",
      "id",
      "is_active",
      "must_change_password",
      "role",
      "username",
    ]);
    const asUser = await listUsers(await clientAs(plain));
    expect(asUser.map((user) => user.id)).toEqual([plain.id]);
  });
});

describe("createUser (T8.5)", () => {
  test("creates a user who must change the password, with a default profile", async () => {
    const username = newName();
    const result = await createUser(adminClient(), {
      username,
      displayName: "Pak Baru",
      tempPassword: "sementara-2026",
    });
    expect(result).toEqual({ ok: true });

    const row = await appUser(username);
    expect(row).toMatchObject({
      role: "user",
      must_change_password: true,
      is_active: true,
      display_name: "Pak Baru",
    });
    const { data: profiles } = await adminClient()
      .from("profiles")
      .select("full_name, nickname")
      .eq("owner_id", row!.id)
      .throwOnError();
    expect(profiles).toEqual([{ full_name: "Pak Baru", nickname: "Pak Baru" }]);
    expect(await login(username, "sementara-2026")).toEqual({ ok: true });
  });

  test("a taken username is refused and no second Auth user is left", async () => {
    const result = await createUser(adminClient(), {
      username: plain.username,
      displayName: "Kembar",
      tempPassword: "sementara-2026",
    });
    expect(result).toEqual({ error: "Username sudah dipakai." });
    expect(ADMIN_ERRORS.taken).toBe("Username sudah dipakai.");
    // Only this email: other test files create users in parallel.
    const { data } = await adminClient().auth.admin.listUsers({
      perPage: 1000,
    });
    expect(
      data.users.filter((user) => user.email === plain.email),
    ).toHaveLength(1);
  });

  test("a failed app_users insert deletes the Auth user it made", async () => {
    const username = newName();
    // display_name over 30 breaks the check constraint, after Auth already made the user.
    await expect(
      createUser(adminClient(), {
        username,
        displayName: "x".repeat(31),
        tempPassword: "sementara-2026",
      }),
    ).rejects.toMatchObject({ code: "23514" });
    const { data } = await adminClient().auth.admin.listUsers({
      perPage: 1000,
    });
    expect(
      data.users.some((user) => user.email?.startsWith(`${username}@`)),
    ).toBe(false);
  });

  test("a common temporary password is refused", async () => {
    const username = newName();
    const result = await createUser(adminClient(), {
      username,
      displayName: "Umum",
      tempPassword: "Password1",
    });
    expect(result).toEqual({ error: ADMIN_ERRORS.common });
    expect(await appUser(username)).toBeNull();
  });
});

describe("resetPassword (T8.6)", () => {
  test("sets a new temporary password and must_change_password", async () => {
    const user = await createTestUser("reset");
    users.push(user);
    const result = await resetPassword(adminClient(), {
      userId: user.id,
      tempPassword: "reset-sementara-9",
    });
    expect(result).toEqual({ ok: true });
    expect((await appUser(user.username))?.must_change_password).toBe(true);
    expect(await login(user.username, "reset-sementara-9")).toEqual({
      ok: true,
    });
    expect(await login(user.username, user.password)).toEqual({
      error: LOGIN_ERRORS.invalid,
    });
  });

  test("a common password is refused and the old one still works", async () => {
    const user = await createTestUser("reset2");
    users.push(user);
    expect(
      await resetPassword(adminClient(), {
        userId: user.id,
        tempPassword: "iloveyou",
      }),
    ).toEqual({ error: ADMIN_ERRORS.common });
    expect(await login(user.username, user.password)).toEqual({ ok: true });
  });

  test("an unknown user id says the account is missing", async () => {
    expect(
      await resetPassword(adminClient(), {
        userId: "6f1c2b9e-4d3a-4f5b-9c8d-7e6f5a4b3c2d",
        tempPassword: "reset-sementara-9",
      }),
    ).toEqual({ error: ADMIN_ERRORS.missing });
  });
});

describe("setActive (T8.6)", () => {
  test("disabling refuses the next login with the PRD message and the refresh token", async () => {
    const user = await createTestUser("matikan");
    users.push(user);
    const session = await clientAs(user);

    expect(
      await setActive(adminClient(), adminUser.id, {
        userId: user.id,
        active: false,
      }),
    ).toEqual({ ok: true });
    expect((await appUser(user.username))?.is_active).toBe(false);
    expect(await login(user.username, user.password)).toEqual({
      error: "Akun dinonaktifkan. Hubungi admin.",
    });
    const { error } = await session.auth.refreshSession();
    expect(error?.code).toBe("user_banned");

    expect(
      await setActive(adminClient(), adminUser.id, {
        userId: user.id,
        active: true,
      }),
    ).toEqual({ ok: true });
    expect(await login(user.username, user.password)).toEqual({ ok: true });
  });

  test("an admin cannot disable their own account", async () => {
    expect(
      await setActive(adminClient(), adminUser.id, {
        userId: adminUser.id,
        active: false,
      }),
    ).toEqual({ error: "Kamu tidak bisa menonaktifkan akunmu sendiri." });
    expect((await appUser(adminUser.username))?.is_active).toBe(true);
  });
});

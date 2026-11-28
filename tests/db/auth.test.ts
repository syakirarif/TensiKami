import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { LOGIN_ERRORS, signInWithThrottle } from "@/lib/data/auth";
import {
  adminClient,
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

async function signIn(username: string, password: string) {
  const client = freshClient();
  const result = await signInWithThrottle(client, adminClient(), {
    username,
    password,
  });
  const { data } = await client.auth.getSession();
  return { result, session: data.session };
}

const users: TestUser[] = [];
async function newUser(name: string) {
  const user = await createTestUser(name);
  users.push(user);
  return user;
}

afterAll(async () => {
  for (const user of users) await deleteTestUser(user);
});

describe("signInWithThrottle", () => {
  let user: TestUser;
  beforeAll(async () => {
    user = await newUser("login");
  });

  test("correct credentials return ok and leave a session", async () => {
    const { result, session } = await signIn(user.username, user.password);
    expect(result).toEqual({ ok: true });
    expect(session?.user.id).toBe(user.id);
  });

  test("wrong password and unknown username give the same message", async () => {
    const wrong = await signIn(user.username, "salah-sekali");
    const unknown = await signIn("tidak_ada_xyz", "salah-sekali");
    expect(wrong.result).toEqual({ error: LOGIN_ERRORS.invalid });
    expect(unknown.result).toEqual({ error: LOGIN_ERRORS.invalid });
    expect(LOGIN_ERRORS.invalid).toBe("Username atau password salah");
    expect(wrong.session).toBeNull();
  });

  test("is_active=false is refused and no session remains", async () => {
    const inactive = await newUser("nonaktif");
    await adminClient()
      .from("app_users")
      .update({ is_active: false })
      .eq("id", inactive.id)
      .throwOnError();
    const { result, session } = await signIn(
      inactive.username,
      inactive.password,
    );
    expect(result).toEqual({ error: "Akun dinonaktifkan. Hubungi admin." });
    expect(session).toBeNull();
  });

  test("a banned auth user is refused as disabled", async () => {
    const banned = await newUser("banned");
    const { error } = await adminClient().auth.admin.updateUserById(banned.id, {
      ban_duration: "876000h",
    });
    expect(error).toBeNull();
    const { result, session } = await signIn(banned.username, banned.password);
    expect(result).toEqual({ error: LOGIN_ERRORS.disabled });
    expect(session).toBeNull();
  });

  test("the 6th failure in 15 minutes is throttled, even with the right password", async () => {
    const target = await newUser("throttle");
    for (let i = 0; i < 5; i++) {
      const { result } = await signIn(target.username, `salah-${i}`);
      expect(result).toEqual({ error: LOGIN_ERRORS.invalid });
    }
    const { result, session } = await signIn(target.username, target.password);
    expect(result).toEqual({
      error: "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.",
    });
    expect(session).toBeNull();
  });

  test("refused tries are not recorded, so the lock cannot be extended", async () => {
    const target = await newUser("sambung");
    for (let i = 0; i < 8; i++) await signIn(target.username, "salah");
    const { count } = await adminClient()
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .eq("username", target.username);
    expect(count).toBe(5);
  });

  test("unknown usernames leave no trace in login_attempts", async () => {
    const name = `hantu_${Date.now() % 1e6}`;
    await signIn(name, "salah");
    const { count } = await adminClient()
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .eq("username", name);
    expect(count).toBe(0);
  });

  test("failures older than 15 minutes do not count", async () => {
    const target = await newUser("lama");
    const old = new Date(Date.now() - 16 * 60_000).toISOString();
    await adminClient()
      .from("login_attempts")
      .insert(
        Array.from({ length: 5 }, () => ({
          username: target.username,
          attempted_at: old,
        })),
      )
      .throwOnError();
    const { result } = await signIn(target.username, target.password);
    expect(result).toEqual({ ok: true });
  });

  test("a failed try deletes the username's rows older than 15 minutes", async () => {
    const target = await newUser("prune");
    await adminClient()
      .from("login_attempts")
      .insert({
        username: target.username,
        attempted_at: new Date(Date.now() - 16 * 60_000).toISOString(),
      })
      .throwOnError();
    await signIn(target.username, "salah");
    const { count } = await adminClient()
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .eq("username", target.username);
    expect(count).toBe(1);
  });

  test("a successful login clears earlier failures", async () => {
    const target = await newUser("reset");
    for (let i = 0; i < 4; i++) await signIn(target.username, "salah");
    expect((await signIn(target.username, target.password)).result).toEqual({
      ok: true,
    });
    const { count } = await adminClient()
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .eq("username", target.username);
    expect(count).toBe(0);
  });
});

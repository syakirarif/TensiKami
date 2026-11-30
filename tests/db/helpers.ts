import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
// These tests create and delete users; never let them reach a remote project.
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname))
  throw new Error(
    "tests/db must target the local stack. Put local values in .env.test.local (npx supabase status -o env).",
  );
const publishableKey = requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const secretKey = requireEnv("SUPABASE_SECRET_KEY");
const emailDomain = requireEnv("USERNAME_EMAIL_DOMAIN");

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

export type TestUser = {
  id: string;
  username: string;
  email: string;
  password: string;
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value)
    throw new Error(
      `${name} is not set; fill .env.local from npx supabase status -o env`,
    );
  return value;
}

export function adminClient() {
  return createClient(url, secretKey, noSession);
}

// The random suffix keeps reruns independent when an earlier run left users behind.
// must_change_password is false like the seed users, so e2e pages open without /ganti-password.
export async function createTestUser(
  username: string,
  { mustChangePassword = false } = {},
): Promise<TestUser> {
  const fullUsername = `${username}_${randomBytes(3).toString("hex")}`;
  const email = `${fullUsername}@${emailDomain}`;
  const password = randomBytes(18).toString("base64url");
  const admin = adminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;

  const id = data.user.id;
  const insert = await admin.from("app_users").insert({
    id,
    username: fullUsername,
    display_name: username,
    must_change_password: mustChangePassword,
  });
  if (insert.error) {
    await admin.auth.admin.deleteUser(id);
    throw insert.error;
  }
  return { id, username: fullUsername, email, password };
}

export async function clientAs(user: TestUser) {
  const client = createClient(url, publishableKey, noSession);
  const { error } = await client.auth.signInWithPassword({
    email: user.email,
    password: user.password,
  });
  if (error) throw error;
  return client;
}

// app_users and everything below it cascade from auth.users.
export async function deleteTestUser(user: TestUser) {
  const { error } = await adminClient().auth.admin.deleteUser(user.id);
  if (error) throw error;
}

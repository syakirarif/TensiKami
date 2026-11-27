import { expect, test } from "vitest";
import {
  adminClient,
  clientAs,
  createTestUser,
  deleteTestUser,
} from "./helpers";

test("creates two signed-in users and removes them afterwards", async () => {
  const a = await createTestUser("harness_a");
  const b = await createTestUser("harness_b");
  try {
    const asA = await clientAs(a);
    const asB = await clientAs(b);
    expect((await asA.auth.getUser()).data.user?.id).toBe(a.id);
    expect((await asB.auth.getUser()).data.user?.id).toBe(b.id);
  } finally {
    await deleteTestUser(a);
    await deleteTestUser(b);
  }

  const { data, error } = await adminClient()
    .from("app_users")
    .select("id")
    .in("id", [a.id, b.id]);
  expect(error).toBeNull();
  expect(data).toEqual([]);
});

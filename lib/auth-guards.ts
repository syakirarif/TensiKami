import "server-only";
import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";

// PRD §13 US11: anyone who is not an active admin gets 404, so /admin does not reveal it exists.
// Call it in the admin page and at the start of every admin Server Action.
export async function requireAdmin() {
  const client = await createClient();
  const { data } = await client.auth.getClaims();
  if (!data || !(await isAdmin(client))) notFound();
  return { client, actorId: data.claims.sub };
}

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { pushSubscriptionSchema, pushUnsubscribeSchema } from "@/lib/schemas";

type Client = SupabaseClient<Database>;

export type PushMutationResult = { ok: true } | { error: string };

// Upsert by endpoint (PRD §9), owner from the session, never from the body. A phone shared by
// two family accounts keeps one endpoint: the row of the account signed in before moves here.
// admin is the secret key client and deletes only that one endpoint's foreign row.
export async function saveSubscription(
  client: Client,
  admin: Client,
  body: unknown,
  userAgent: string | null,
): Promise<PushMutationResult> {
  const parsed = pushSubscriptionSchema.safeParse(body);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { data: auth } = await client.auth.getClaims();
  if (!auth) throw new Error("no session");
  const owner = auth.claims.sub;
  const { endpoint, keys } = parsed.data;

  await admin
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint)
    .neq("owner_id", owner)
    .throwOnError();
  await client
    .from("push_subscriptions")
    .upsert(
      {
        owner_id: owner,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        user_agent: userAgent?.slice(0, 300) ?? null,
      },
      { onConflict: "endpoint" },
    )
    .throwOnError();
  return { ok: true };
}

// RLS limits the delete to the caller's own rows; a foreign endpoint deletes nothing.
export async function deleteSubscription(
  client: Client,
  body: unknown,
): Promise<PushMutationResult> {
  const parsed = pushUnsubscribeSchema.safeParse(body);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await client
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", parsed.data.endpoint)
    .throwOnError();
  return { ok: true };
}

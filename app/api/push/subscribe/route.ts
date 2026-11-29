import { type NextRequest, NextResponse } from "next/server";
import {
  deleteSubscription,
  type PushMutationResult,
  saveSubscription,
} from "@/lib/data/push-subscriptions";
import { isSameOrigin } from "@/lib/auth";
import { logUnexpected } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// PRD §9 POST and DELETE /api/push/subscribe. Session required; the body is untrusted.
async function handle(
  request: NextRequest,
  where: string,
  mutate: (
    client: Awaited<ReturnType<typeof createClient>>,
    body: unknown,
  ) => Promise<PushMutationResult>,
) {
  // CSRF, as in /keluar: only our own pages may change this device's subscription.
  if (!isSameOrigin(request.headers))
    return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const client = await createClient();
  const { data: auth } = await client.auth.getClaims();
  if (!auth)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  try {
    const result = await mutate(client, body);
    return "ok" in result
      ? NextResponse.json({ ok: true })
      : NextResponse.json(result, { status: 400 });
  } catch (error) {
    logUnexpected(where, error);
    return NextResponse.json(
      { error: "Gagal menyimpan. Coba lagi." },
      { status: 500 },
    );
  }
}

export function POST(request: NextRequest) {
  return handle(request, "push.subscribe", (client, body) =>
    saveSubscription(
      client,
      createAdminClient(),
      body,
      request.headers.get("user-agent"),
    ),
  );
}

export function DELETE(request: NextRequest) {
  return handle(request, "push.unsubscribe", deleteSubscription);
}

import { type NextRequest, NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth";
import { AI_MESSAGES } from "@/lib/ai";
import { createInsight } from "@/lib/data/ai-insights";
import { generateInsight } from "@/lib/gemini";
import { logUnexpected } from "@/lib/log";
import { createClient } from "@/lib/supabase/server";

// Gemini gets 20 s (lib/gemini.ts); the reads and the insert fit in the rest.
export const maxDuration = 30;

// PRD §9 POST /api/ai/insight. Session required; the body is untrusted.
export async function POST(request: NextRequest) {
  // CSRF, as in /api/push/subscribe: each call spends the shared Gemini quota.
  if (!isSameOrigin(request.headers))
    return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const client = await createClient();
  const { data: auth } = await client.auth.getClaims();
  if (!auth)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  try {
    const reply = await createInsight(client, body, generateInsight);
    return NextResponse.json(reply.body, { status: reply.status });
  } catch (error) {
    logUnexpected("ai.insight", error);
    return NextResponse.json(
      { error: AI_MESSAGES.unavailable },
      { status: 500 },
    );
  }
}

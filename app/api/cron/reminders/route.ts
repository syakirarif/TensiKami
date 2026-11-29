import { createHash, timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { runReminderCron } from "@/lib/data/reminder-cron";
import { sendPush } from "@/lib/push";
import { createAdminClient } from "@/lib/supabase/admin";

// pg_net waits 10 s (D11); the route must answer before that.
export const maxDuration = 10;

// Hashing first gives equal lengths, which timingSafeEqual needs; an unset secret never matches.
function authorized(header: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}

export async function POST(request: NextRequest) {
  if (!authorized(request.headers.get("authorization")))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(
      await runReminderCron(createAdminClient(), sendPush),
    );
  } catch (error) {
    console.error({
      event: "cron_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "cron failed" }, { status: 500 });
  }
}

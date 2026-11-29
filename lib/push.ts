import "server-only";
import { sendNotification, WebPushError } from "web-push";
import { requireEnv } from "@/lib/env";

export type PushPayload = { title: string; body: string; url: string };
export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushResult = "sent" | "gone" | "failed";

// PRD §9 cron step 3. The body holds only the label and the nickname, never readings.
export function reminderPayload(
  label: string,
  profile: { id: string; nickname: string } | null,
): PushPayload {
  return {
    title: "Waktunya cek tensi",
    body: profile ? `${label} · ${profile.nickname}` : label,
    url: profile ? `/catat?p=${encodeURIComponent(profile.id)}` : "/catat",
  };
}

// VAPID per call, not setVapidDetails: no module state shared between requests.
// TTL 600: a reminder older than its 10 minute window is not worth showing.
export async function sendPush(
  target: PushTarget,
  payload: PushPayload,
  send: typeof sendNotification = sendNotification,
): Promise<PushResult> {
  try {
    await send(
      {
        endpoint: target.endpoint,
        keys: { p256dh: target.p256dh, auth: target.auth },
      },
      JSON.stringify(payload),
      {
        vapidDetails: {
          subject: requireEnv("VAPID_SUBJECT"),
          publicKey: requireEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
          privateKey: requireEnv("VAPID_PRIVATE_KEY"),
        },
        TTL: 600,
        urgency: "high",
        // web-push has no default timeout; one stuck push service must not hold the cron run.
        timeout: 5000,
      },
    );
    return "sent";
  } catch (error) {
    // PRD §9 step 5: the push service says this subscription no longer exists.
    if (
      error instanceof WebPushError &&
      (error.statusCode === 404 || error.statusCode === 410)
    )
      return "gone";
    // Plan 5.2: status code only; the endpoint identifies a device.
    console.error({
      event: "push_failed",
      status: error instanceof WebPushError ? error.statusCode : null,
    });
    return "failed";
  }
}

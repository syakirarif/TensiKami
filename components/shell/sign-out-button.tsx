"use client";

import type { FormEvent } from "react";

// D22: a shared family phone must stop getting this account's reminders, which name its profiles.
// The push steps run first; whatever happens there, the form still signs out. Without JS the
// form posts as is.
async function dropPushSubscription() {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return;
  try {
    const response = await fetch("/api/push/subscribe", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`unsubscribe ${response.status}`);
  } finally {
    // Even if the server kept the row, a dead endpoint answers 410 and the cron deletes it.
    await subscription.unsubscribe();
  }
}

export function SignOutButton() {
  const signOut = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      await dropPushSubscription();
    } catch (error) {
      console.error({
        event: "push_unsubscribe_failed",
        message: error instanceof Error ? error.message : String(error),
      });
    }
    // submit() skips this handler, so it posts once.
    form.submit();
  };

  return (
    <form method="post" action="/keluar" onSubmit={signOut}>
      <button type="submit" className="btn btn-secondary w-full">
        Keluar
      </button>
    </form>
  );
}

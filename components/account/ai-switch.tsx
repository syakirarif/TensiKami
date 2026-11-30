"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { setAiConsent } from "@/lib/actions/account";
import { AI_CONSENT_TEXT } from "@/lib/ai";

// PRD §14 Risk Gemini: AI can be switched off per account. Off clears ai_consent_at, so the
// Beranda card asks for consent again; on gives the consent described below the switch.
export function AiSwitch({ on }: { on: boolean }) {
  // Shown while the action runs; afterwards the revalidated page carries the saved value (rollback).
  const [checked, setChecked] = useOptimistic(on);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const toggle = (value: boolean) =>
    startTransition(async () => {
      setChecked(value);
      setError(null);
      const result = await setAiConsent(value).catch(() => ({
        error: "Gagal menyimpan. Coba lagi.",
      }));
      if ("error" in result) setError(result.error);
    });

  return (
    <div className="flex flex-col gap-3">
      {/* The wrapping label is the 48px tap target; clicking it toggles the switch inside. */}
      <label
        htmlFor="ai-switch"
        className="flex min-h-12 items-center justify-between gap-3 font-semibold"
      >
        <span id="ai-switch-label">Analisis AI</span>
        <Switch
          id="ai-switch"
          checked={checked}
          onCheckedChange={toggle}
          aria-labelledby="ai-switch-label"
          aria-describedby="ai-switch-note"
        />
      </label>
      <p id="ai-switch-note" className="text-text-muted">
        {AI_CONSENT_TEXT}
      </p>
      <div role="alert" className="empty:hidden">
        {error && <p className="font-semibold text-error">{error}</p>}
      </div>
    </div>
  );
}

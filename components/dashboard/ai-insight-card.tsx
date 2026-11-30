"use client";

import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { useState, useTransition } from "react";
import {
  AI_CONSENT_TEXT,
  AI_LABEL,
  AI_MESSAGES,
  AI_MIN_READINGS,
  notEnoughText,
} from "@/lib/ai";
import { setAiConsent } from "@/lib/actions/account";
import type { AiInsightContent } from "@/lib/schemas";

export type CardInsight = {
  created_at: string;
  reading_count: number;
  content: AiInsightContent;
};

function List({ items }: { items: string[] }) {
  if (!items.length) return <p>Tidak ada.</p>;
  return (
    <ul className="flex list-disc flex-col gap-1 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

// PRD §6 Kartu Analisis AI. The model's text is rendered as plain text, never as HTML (LLM10).
function InsightBody({
  insight,
  timeZone,
}: {
  insight: CardInsight;
  timeZone: string;
}) {
  const { content } = insight;
  const made = format(insight.created_at, "d MMM yyyy, HH.mm", {
    in: tz(timeZone),
    locale: localeId,
  });
  return (
    <div className="flex flex-col gap-4">
      <p className="text-caption text-text-muted">
        Dibuat {made} dari {insight.reading_count} pengukuran
      </p>
      <div className="flex flex-col gap-1">
        <h3 className="font-bold">Ringkasan</h3>
        <p>{content.ringkasan}</p>
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="font-bold">Pola</h3>
        <List items={content.pola} />
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="font-bold">Saran</h3>
        <List items={content.saran} />
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="font-bold">Kapan ke dokter</h3>
        <p>{content.kapanKeDokter}</p>
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="font-bold">Keterbatasan data</h3>
        <p>{content.keterbatasanData ?? "Tidak ada."}</p>
      </div>
    </div>
  );
}

export function AiInsightCard({
  profileId,
  from,
  to,
  count,
  minor,
  consented,
  timeZone,
  latest,
}: {
  profileId: string;
  from: string;
  to: string;
  count: number;
  minor: boolean;
  consented: boolean;
  timeZone: string;
  latest: CardInsight | null;
}) {
  const [insight, setInsight] = useState(latest);
  const [consent, setConsent] = useState(consented);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reason = minor
    ? AI_MESSAGES.minor
    : count < AI_MIN_READINGS
      ? notEnoughText(count)
      : null;

  const create = (withConsent: boolean) =>
    startTransition(async () => {
      setError(null);
      if (withConsent) {
        const saved = await setAiConsent(true).catch(() => ({
          error: "Gagal menyimpan. Coba lagi.",
        }));
        if ("error" in saved) return setError(saved.error);
        setConsent(true);
      }
      try {
        const response = await fetch("/api/ai/insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileId, from, to }),
        });
        const body = await response.json().catch(() => null);
        if (response.ok) return setInsight(body as CardInsight);
        // PRD §6 Sesi habis: a reload lets the proxy send the user to /login?next= and back.
        if (response.status === 401) return window.location.reload();
        if (response.status === 403 && body?.error === AI_MESSAGES.consent)
          setConsent(false);
        // The route answers in Indonesian; anything else is the PRD's unavailable text.
        setError(
          typeof body?.error === "string" && response.status < 500
            ? body.error
            : AI_MESSAGES.unavailable,
        );
      } catch {
        setError(AI_MESSAGES.unavailable);
      }
    });

  return (
    <section className="card flex flex-col gap-4" aria-labelledby="analisis-ai">
      <h2 id="analisis-ai" className="text-title font-bold">
        Analisis AI
      </h2>
      {/* PRD §13 US6: always above the result, with no control that hides it. */}
      <p className="font-semibold">{AI_LABEL}</p>

      {insight && <InsightBody insight={insight} timeZone={timeZone} />}

      <div role="alert" className="empty:hidden">
        {error && <p className="font-semibold text-error">{error}</p>}
      </div>

      {reason ? (
        <>
          <p id="ai-reason">{reason}</p>
          <button
            type="button"
            className="btn btn-primary w-full"
            disabled
            aria-describedby="ai-reason"
          >
            Buat analisis AI
          </button>
        </>
      ) : consent ? (
        <button
          type="button"
          className="btn btn-primary w-full"
          disabled={pending}
          onClick={() => create(false)}
        >
          {pending ? "Membuat analisis…" : "Buat analisis AI"}
        </button>
      ) : (
        <>
          <p id="ai-consent">{AI_CONSENT_TEXT}</p>
          <button
            type="button"
            className="btn btn-primary w-full"
            disabled={pending}
            aria-describedby="ai-consent"
            onClick={() => create(true)}
          >
            {pending ? "Membuat analisis…" : "Setuju dan buat analisis"}
          </button>
        </>
      )}
    </section>
  );
}

import Link from "next/link";

// PRD §7 GuideLink: "Pelajari" next to the number it explains. The label names the topic for screen readers.
export function GuideLink({ id, topic }: { id: string; topic: string }) {
  return (
    <Link
      href={`/panduan#${id}`}
      aria-label={`Pelajari ${topic} di Panduan`}
      className="inline-flex min-h-12 items-center font-semibold text-primary underline underline-offset-4 hover:decoration-2 active:decoration-2"
    >
      Pelajari
    </Link>
  );
}

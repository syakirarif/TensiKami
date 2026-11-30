"use client";

import { type ReactNode, useEffect, useRef } from "react";
import type { GuideSource } from "@/lib/panduan-content";

// PRD §7 GuideSection: a native <details>, so every topic reads without JavaScript. The only client
// code opens the topic the URL hash names, on load and on hashchange (PRD §10).
export function GuideSection({
  id,
  title,
  sources,
  children,
}: {
  id: string;
  title: string;
  sources?: readonly GuideSource[];
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const openIfTarget = () => {
      if (location.hash === `#${id}` && ref.current) ref.current.open = true;
    };
    openIfTarget();
    window.addEventListener("hashchange", openIfTarget);
    return () => window.removeEventListener("hashchange", openIfTarget);
  }, [id]);

  return (
    <details ref={ref} id={id} className="card p-0">
      <summary className="min-h-12 px-4 py-3 font-semibold sm:px-5">
        {title}
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4 sm:px-5 sm:pb-5">
        {children}
        {sources && (
          <div className="text-caption text-text-muted">
            <p className="font-semibold">Sumber</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {sources.map(({ dokumen, bab, halaman }) => (
                <li key={`${dokumen} ${bab}`}>
                  {dokumen}, {bab}, hal. {halaman}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}

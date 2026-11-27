"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const OPTIONS = [
  { value: "system", label: "Sistem", hint: "Ikut pengaturan HP" },
  { value: "light", label: "Terang", hint: null },
  { value: "dark", label: "Gelap", hint: null },
];

const noop = () => () => {};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // The stored theme is only known in the browser; render none checked on the server.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-title font-semibold">Tema</legend>
      {OPTIONS.map(({ value, label, hint }) => (
        <label
          key={value}
          className="flex min-h-12 items-center gap-3 rounded-md border-[1.5px] border-border-strong px-4 py-2 hover:bg-bg has-checked:border-2 has-checked:border-primary"
        >
          <input
            type="radio"
            name="theme"
            value={value}
            checked={mounted && theme === value}
            onChange={() => setTheme(value)}
            className="size-5 shrink-0 accent-primary"
          />
          <span className="flex flex-col">
            <span className="font-semibold">{label}</span>
            {hint && (
              <span className="text-caption text-text-muted">{hint}</span>
            )}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

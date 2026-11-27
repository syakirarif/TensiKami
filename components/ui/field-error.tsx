import { WarningCircle } from "@phosphor-icons/react/dist/ssr";

// DESIGN.md bagian 8: error text in `error` with the WarningCircle icon, so it is never color alone.
export function FieldError({ id, text }: { id: string; text: string }) {
  return (
    <p id={id} className="flex items-start gap-2 text-error">
      <WarningCircle
        size={20}
        weight="bold"
        aria-hidden="true"
        className="mt-0.5 shrink-0"
      />
      {text}
    </p>
  );
}

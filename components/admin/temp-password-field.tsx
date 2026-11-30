import { FieldError } from "@/components/ui/field-error";

// Shared by Buat akun and Reset password. Plain text, not type="password": the admin reads it
// out to the account owner, and autocomplete stays off so no manager saves it as the admin's own.
export function TempPasswordField({
  id,
  error,
  onChange,
}: {
  id: string;
  error?: string;
  onChange: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        Password sementara
      </label>
      <input
        id={id}
        name="tempPassword"
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        maxLength={72}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        className="input"
        onChange={onChange}
      />
      <p id={`${id}-hint`} className="text-text-muted">
        Minimal 8 karakter. Pemilik akun wajib menggantinya saat pertama masuk.
      </p>
      {error && <FieldError id={`${id}-error`} text={error} />}
    </div>
  );
}

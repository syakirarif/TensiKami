"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Heartbeat } from "@phosphor-icons/react";
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { BpCategoryChip } from "@/components/readings/bp-category-chip";
import { ConfirmDialog } from "@/components/shell/confirm-dialog";
import { OfflineBanner, useOnline } from "@/components/shell/offline-banner";
import { FieldError } from "@/components/ui/field-error";
import {
  BP_CATEGORY_LABELS,
  bigSystolicGap,
  bpCategory,
  defaultPeriod,
} from "@/lib/bp";
import { makeReadingSchema, type ReadingInput } from "@/lib/schemas";

type SaveResult = { ok: true } | { needsConfirm: true } | { error: string };

const SAVE_FAILED = "Gagal menyimpan. Coba lagi.";
type TextField = "systolic" | "diastolic" | "pulse" | "measuredAt" | "note";

const LABELS: Record<TextField, string> = {
  systolic: "SYS (mmHg)",
  diastolic: "DIA (mmHg)",
  pulse: "PULSE (/menit)",
  measuredAt: "Waktu ukur",
  note: "Catatan",
};

// PRD §6: the same top-to-bottom order as the OMRON display.
const NUMBERS = [
  { name: "systolic", next: "diastolic" },
  { name: "diastolic", next: "pulse" },
  { name: "pulse", next: "measuredAt" },
] as const;

const PERIODS = [
  { value: "pagi", label: "Pagi" },
  { value: "malam", label: "Malam" },
  { value: "lainnya", label: "Lainnya" },
] as const;

const CHOICE =
  "flex min-h-12 items-center gap-3 rounded-md border-[1.5px] border-border-strong px-4 py-2 hover:bg-bg has-checked:border-2 has-checked:border-primary";
const TICK = "size-5 shrink-0 accent-primary";

// measuredAt is "YYYY-MM-DDTHH:mm" wall time, so the hour sits at 11 to 13.
const hourOf = (measuredAt: string) => Number(measuredAt.slice(11, 13));

export function ReadingForm({
  timeZone,
  initialValues,
  submitAction,
  onSaved,
  previousSystolic,
}: {
  timeZone: string;
  initialValues: ReadingInput;
  submitAction: (
    input: ReadingInput,
    options: { confirmDuplicate: boolean },
  ) => Promise<SaveResult>;
  // Runs inside the save transition, so the button stays "Menyimpan…" until it settles.
  onSaved: (input: ReadingInput) => void | Promise<void>;
  // seq=2: SYS of the first measurement of the session (PRD §6 langkah 8).
  previousSystolic?: number | null;
}) {
  const online = useOnline();
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<{
    error: string;
    confirmDuplicate: boolean;
  }>();
  const [askDuplicate, setAskDuplicate] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const schema = useMemo(() => makeReadingSchema(timeZone), [timeZone]);
  const {
    register,
    control,
    handleSubmit,
    trigger,
    clearErrors,
    getValues,
    getFieldState,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<ReadingInput, unknown, ReadingInput>({
    // raw: the action takes the wall-time strings and parses them again with the account zone.
    resolver: zodResolver(schema, undefined, { raw: true }),
    defaultValues: initialValues,
    reValidateMode: "onBlur",
  });

  // One polite region for the page: field errors on blur and category changes.
  const [announcement, setAnnouncement] = useState("");
  // A moment later, so it does not talk over the field that just got focus.
  const announce = useCallback(
    (text: string) => setTimeout(() => setAnnouncement(text), 500),
    [],
  );

  const [systolic, diastolic, note] = useWatch({
    control,
    name: ["systolic", "diastolic", "note"],
  });
  const sys = schema.shape.systolic.safeParse(systolic);
  const dia = schema.shape.diastolic.safeParse(diastolic);
  const bp =
    sys.success && dia.success && sys.data > dia.data
      ? { systolic: sys.data, diastolic: dia.data }
      : null;
  const bigGap =
    sys.success &&
    previousSystolic != null &&
    bigSystolicGap(previousSystolic, sys.data);
  const categoryLabel =
    bp && BP_CATEGORY_LABELS[bpCategory(bp.systolic, bp.diastolic)];
  // Only a new category is spoken; values passing through the same category stay quiet.
  const spokenCategory = useRef(categoryLabel);
  useEffect(() => {
    if (!categoryLabel || categoryLabel === spokenCategory.current) return;
    spokenCategory.current = categoryLabel;
    const timer = announce(`Kategori: ${categoryLabel}`);
    return () => clearTimeout(timer);
  }, [categoryLabel, announce]);

  // Plan 5.4: check on blur only if the value changed, clear the error as soon as the user types.
  const textField = (name: TextField) => ({
    onChange: () => {
      if (getFieldState(name).error) clearErrors(name);
    },
    onBlur: async () => {
      if (getValues(name) === initialValues[name]) return;
      // The SYS > DIA error sits on DIA, so a changed SYS rechecks a changed DIA too.
      const dependent =
        name === "systolic" &&
        getValues("diastolic") !== initialValues.diastolic;
      await trigger(dependent ? [name, "diastolic"] : name);
      const message = getFieldState(name).error?.message;
      if (!message) return;
      setAnnouncement("");
      announce(`${LABELS[name]}: ${message}`);
    },
  });

  const timeInput = register("measuredAt", textField("measuredAt"));
  const periodInput = register("period");

  // A saved period that does not match its hour was picked by hand, so it stops following the time.
  const periodFollowsTime = useRef(
    initialValues.period === defaultPeriod(hourOf(initialValues.measuredAt)),
  );

  // PRD §6 langkah 3: the keyboard's Next key moves on. iOS sends it as Enter, which would submit.
  const nextOnEnter =
    (next: "diastolic" | "pulse" | "measuredAt") =>
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
      event.preventDefault();
      setFocus(next);
    };

  const save = (confirmDuplicate: boolean) =>
    handleSubmit(
      (input) =>
        startTransition(async () => {
          setFailure(undefined);
          let saved: SaveResult;
          try {
            saved = await submitAction(input, { confirmDuplicate });
          } catch {
            // The request never reached the server (network down, route blocked).
            saved = { error: SAVE_FAILED };
          }
          if ("ok" in saved) await onSaved(input);
          else if ("needsConfirm" in saved) setAskDuplicate(true);
          else setFailure({ error: saved.error, confirmDuplicate });
        }),
      (invalid) => {
        setFailure(undefined);
        // The medication radios live in the closed details: open it so the error is seen.
        if (invalid.medicationTiming) setAdvancedOpen(true);
      },
    );

  // aria-invalid appears only once the field has an error (after blur or submit), never on page load.
  const fieldProps = (name: TextField) => ({
    id: name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const fieldError = (name: TextField) => {
    const message = errors[name]?.message;
    return message && <FieldError id={`${name}-error`} text={message} />;
  };

  return (
    <>
      {/* method="post": a submit before hydration must not put the values in the URL. */}
      <form
        onSubmit={save(false)}
        method="post"
        noValidate
        className="flex flex-col gap-5"
      >
        <OfflineBanner />
        {NUMBERS.map(({ name, next }) => (
          <div key={name} className="flex flex-col gap-2">
            <label htmlFor={name} className="font-semibold">
              {LABELS[name]}
            </label>
            {/* type="text": SYS can be 2 or 3 digits and type="number" adds spinners and accepts "1e2". */}
            <input
              type="text"
              inputMode="numeric"
              enterKeyHint="next"
              autoComplete="off"
              required
              onKeyDown={nextOnEnter(next)}
              className="input text-bp-input font-semibold"
              {...fieldProps(name)}
              {...register(name, textField(name))}
            />
            {fieldError(name)}
          </div>
        ))}

        <p role="status" className="font-semibold empty:hidden">
          {bigGap && "Selisih lebih dari 10 mmHg. Disarankan ukur sekali lagi."}
        </p>

        {bp && (
          <div>
            <BpCategoryChip {...bp} />
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="measuredAt" className="font-semibold">
            {LABELS.measuredAt}
          </label>
          <input
            type="datetime-local"
            required
            className="input"
            {...fieldProps("measuredAt")}
            {...timeInput}
            onChange={(event) => {
              void timeInput.onChange(event);
              const value = event.target.value;
              if (periodFollowsTime.current && value)
                setValue("period", defaultPeriod(hourOf(value)));
            }}
          />
          {/* Two reserved lines: the 5-minute error wraps at 360px and must not push the period radios mid-tap. */}
          <div className="min-h-12">{fieldError("measuredAt")}</div>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 font-semibold">Periode</legend>
          {PERIODS.map(({ value, label }) => (
            <label key={value} className={CHOICE}>
              <input
                type="radio"
                value={value}
                className={TICK}
                {...periodInput}
                onChange={(event) => {
                  periodFollowsTime.current = false;
                  void periodInput.onChange(event);
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <details
          open={advancedOpen}
          onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
          className="rounded-md border-[1.5px] border-border-strong"
        >
          <summary className="px-4 py-3 font-semibold">Opsi lanjutan</summary>
          <div className="flex flex-col gap-5 px-4 pb-4">
            {/* Unchecked means "not stated", so it is saved as null, not false. */}
            <Controller
              control={control}
              name="cuffOk"
              render={({ field }) => (
                <label className="flex min-h-12 items-center gap-3">
                  <input
                    type="checkbox"
                    ref={field.ref}
                    name={field.name}
                    checked={field.value === true}
                    onChange={(event) =>
                      field.onChange(event.target.checked || null)
                    }
                    onBlur={field.onBlur}
                    className={TICK}
                  />
                  Manset terpasang benar (ikon OK)
                </label>
              )}
            />
            <label className="flex min-h-12 items-center gap-3">
              <input
                type="checkbox"
                className={TICK}
                {...register("irregularHeartbeat")}
              />
              {/* The same symbol as the irregular heartbeat mark on the OMRON display (DESIGN.md bagian 10). */}
              <Heartbeat
                size={20}
                weight="bold"
                aria-hidden="true"
                className="shrink-0"
              />
              Detak tidak teratur terdeteksi
            </label>

            <fieldset>
              <legend className="mb-2 font-semibold">Lengan</legend>
              <div className="grid grid-cols-2 gap-3">
                <label className={CHOICE}>
                  <input
                    type="radio"
                    value="kiri"
                    className={TICK}
                    {...register("arm")}
                  />
                  Kiri
                </label>
                <label className={CHOICE}>
                  <input
                    type="radio"
                    value="kanan"
                    className={TICK}
                    {...register("arm")}
                  />
                  Kanan
                </label>
              </div>
            </fieldset>

            {/* D32: ticked with no choice is "", which the schema refuses; unticking clears the choice. */}
            <Controller
              control={control}
              name="medicationTiming"
              render={({ field, fieldState }) => (
                <div className="flex flex-col gap-3">
                  <label className="flex min-h-12 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={field.value != null}
                      onChange={(event) => {
                        if (fieldState.error) clearErrors(field.name);
                        field.onChange(event.target.checked ? "" : null);
                      }}
                      className={TICK}
                    />
                    Saya minum obat tensi
                  </label>
                  {field.value != null && (
                    <fieldset>
                      <legend className="mb-2 font-semibold">
                        Waktu ukur terhadap obat
                      </legend>
                      <div className="flex flex-col gap-3">
                        {[
                          { value: "sebelum", label: "Sebelum minum obat" },
                          { value: "sesudah", label: "Sesudah minum obat" },
                        ].map(({ value, label }, index) => (
                          <label key={value} className={CHOICE}>
                            <input
                              type="radio"
                              ref={index === 0 ? field.ref : undefined}
                              name={field.name}
                              checked={field.value === value}
                              onChange={() => {
                                clearErrors(field.name);
                                field.onChange(value);
                              }}
                              onBlur={field.onBlur}
                              aria-describedby={
                                fieldState.error
                                  ? "medicationTiming-error"
                                  : undefined
                              }
                              className={TICK}
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                      {fieldState.error?.message && (
                        <FieldError
                          id="medicationTiming-error"
                          text={fieldState.error.message}
                        />
                      )}
                    </fieldset>
                  )}
                </div>
              )}
            />

            <div className="flex flex-col gap-2">
              <label htmlFor="note" className="font-semibold">
                {LABELS.note}
              </label>
              <textarea
                rows={3}
                maxLength={500}
                className="input resize-y"
                {...fieldProps("note")}
                aria-describedby={
                  errors.note ? "note-count note-error" : "note-count"
                }
                {...register("note", textField("note"))}
              />
              <p id="note-count" className="text-caption text-text-muted">
                {(note ?? "").length} dari 500 karakter
              </p>
              {fieldError("note")}
            </div>
          </div>
        </details>

        <div role="alert" className="flex flex-col gap-3 empty:hidden">
          {failure && (
            <>
              <FieldError id="save-error" text={failure.error} />
              <button
                type="button"
                className="btn btn-secondary w-full"
                disabled={pending || !online}
                onClick={save(failure.confirmDuplicate)}
              >
                Coba lagi
              </button>
            </>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={pending || !online}
        >
          {pending ? "Menyimpan…" : "Simpan pengukuran"}
        </button>

        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </form>
      {/* Outside the form: the dialog holds its own form, and forms cannot nest. */}
      <ConfirmDialog
        open={askDuplicate}
        title="Sepertinya sudah tercatat. Simpan lagi?"
        confirmLabel="Simpan lagi"
        onConfirm={() => void save(true)()}
        onClose={() => setAskDuplicate(false)}
      />
    </>
  );
}

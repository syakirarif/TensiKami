"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  type FormEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useForm, useWatch } from "react-hook-form";
import { OfflineBanner, useOnline } from "@/components/shell/offline-banner";
import { FieldError } from "@/components/ui/field-error";
import { createProfile, updateProfile } from "@/lib/actions/profiles";
import {
  ageOn,
  bmi,
  bmiLabel,
  formatDecimal,
  nicknameFromFullName,
} from "@/lib/profile";
import { makeProfileSchema, type ProfileInput } from "@/lib/schemas";

type TextField =
  "fullName" | "nickname" | "birthDate" | "heightCm" | "weightKg";

const LABELS: Record<TextField, string> = {
  fullName: "Nama lengkap",
  nickname: "Nama panggilan",
  birthDate: "Tanggal lahir",
  heightCm: "Tinggi badan",
  weightKg: "Berat badan",
};

const CHOICE =
  "flex min-h-12 items-center gap-3 rounded-md border-[1.5px] border-border-strong px-4 py-2 hover:bg-bg has-checked:border-2 has-checked:border-primary";

export const EMPTY_PROFILE: ProfileInput = {
  fullName: "",
  nickname: "",
  sex: null,
  birthDate: "",
  heightCm: "",
  weightKg: "",
};

// Mounted only while open (the parent keys it per profile), so every open starts from the saved values.
export function ProfileForm({
  profileId,
  initialValues,
  today,
  onClose,
}: {
  // null adds a new profile.
  profileId: string | null;
  initialValues: ProfileInput;
  // The account zone's "YYYY-MM-DD": the date max and the age use it.
  today: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const online = useOnline();
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<string>();
  const schema = useMemo(() => makeProfileSchema(today), [today]);
  const {
    register,
    control,
    handleSubmit,
    trigger,
    clearErrors,
    getValues,
    getFieldState,
    setValue,
    formState: { errors },
  } = useForm<ProfileInput, unknown, ProfileInput>({
    // raw: the action parses the strings again with the same schema.
    resolver: zodResolver(schema, undefined, { raw: true }),
    defaultValues: initialValues,
    reValidateMode: "onBlur",
  });

  // showModal() focuses the first focusable control, which is Nama lengkap.
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  // PRD §13 US4: the nickname follows the first word of the full name until the user types one.
  const nicknameFollows = useRef(
    initialValues.nickname === nicknameFromFullName(initialValues.fullName),
  );

  const [birthDate, heightCm, weightKg] = useWatch({
    control,
    name: ["birthDate", "heightCm", "weightKg"],
  });
  const birth = schema.shape.birthDate.safeParse(birthDate);
  const height = schema.shape.heightCm.safeParse(heightCm);
  const weight = schema.shape.weightKg.safeParse(weightKg);
  const age = birth.success && birth.data ? ageOn(birth.data, today) : null;
  const bmiValue =
    height.success && height.data && weight.success && weight.data
      ? bmi(height.data, weight.data)
      : null;

  // Plan 5.4, as in ReadingForm: check on blur only if the value changed, clear on typing.
  const textField = (name: TextField) => ({
    onChange: () => {
      if (getFieldState(name).error) clearErrors(name);
    },
    onBlur: () => {
      if (getValues(name) !== initialValues[name]) void trigger(name);
    },
  });

  const fullNameInput = register("fullName", textField("fullName"));
  const nicknameInput = register("nickname", textField("nickname"));

  // Built per submit, not during render: the handler closes the dialog through its ref.
  const save = (event: FormEvent<HTMLFormElement>) =>
    handleSubmit((input) =>
      startTransition(async () => {
        setFailure(undefined);
        let result: Awaited<ReturnType<typeof createProfile>>;
        try {
          result = profileId
            ? await updateProfile(profileId, input)
            : await createProfile(input);
        } catch {
          result = { error: "Gagal menyimpan. Coba lagi." };
        }
        if ("ok" in result) ref.current?.close();
        else setFailure(result.error);
      }),
    )(event);

  const describedBy = (name: TextField, extra?: string) =>
    [extra, errors[name] && `${name}-error`].filter(Boolean).join(" ") ||
    undefined;
  const fieldProps = (name: TextField, extra?: string) => ({
    id: name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": describedBy(name, extra),
  });
  const fieldError = (name: TextField) => {
    const message = errors[name]?.message;
    return message && <FieldError id={`${name}-error`} text={message} />;
  };

  const decimalField = (name: "heightCm" | "weightKg", unit: string) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="font-semibold">
        {LABELS[name]}
      </label>
      <div className="flex items-center gap-3">
        {/* type="text": the comma decimal (65,5) is not a valid type="number" value. */}
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className="input max-w-40 tabular-nums"
          {...fieldProps(name, `${name}-unit`)}
          {...register(name, textField(name))}
        />
        <span id={`${name}-unit`} className="font-semibold">
          {unit}
        </span>
      </div>
      {fieldError(name)}
    </div>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="dialog"
      onClose={onClose}
    >
      <h2 id={titleId} className="text-title font-bold">
        {profileId ? "Ubah profil" : "Tambah profil"}
      </h2>
      <form
        onSubmit={save}
        method="post"
        noValidate
        className="flex flex-col gap-5"
      >
        <OfflineBanner />
        <div className="flex flex-col gap-2">
          <label htmlFor="fullName" className="font-semibold">
            {LABELS.fullName}
          </label>
          <input
            type="text"
            autoComplete="off"
            required
            maxLength={100}
            className="input"
            {...fieldProps("fullName")}
            {...fullNameInput}
            onChange={(event) => {
              void fullNameInput.onChange(event);
              if (nicknameFollows.current)
                setValue("nickname", nicknameFromFullName(event.target.value));
            }}
          />
          {fieldError("fullName")}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="nickname" className="font-semibold">
            {LABELS.nickname}
          </label>
          <input
            type="text"
            autoComplete="off"
            required
            maxLength={30}
            className="input"
            {...fieldProps("nickname")}
            {...nicknameInput}
            onChange={(event) => {
              nicknameFollows.current = false;
              void nicknameInput.onChange(event);
            }}
          />
          {fieldError("nickname")}
        </div>

        <fieldset>
          <legend className="mb-2 font-semibold">Jenis kelamin</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className={CHOICE}>
              <input
                type="radio"
                value="L"
                className="size-5 shrink-0 accent-primary"
                {...register("sex")}
              />
              Laki-laki
            </label>
            <label className={CHOICE}>
              <input
                type="radio"
                value="P"
                className="size-5 shrink-0 accent-primary"
                {...register("sex")}
              />
              Perempuan
            </label>
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="birthDate" className="font-semibold">
            {LABELS.birthDate}
          </label>
          <input
            type="date"
            min="1900-01-01"
            max={today}
            className="input"
            {...fieldProps("birthDate")}
            {...register("birthDate", textField("birthDate"))}
          />
          {fieldError("birthDate")}
        </div>

        {decimalField("heightCm", "cm")}
        {decimalField("weightKg", "kg")}

        {/* PRD §13 US4: read-only, shown once the fields they come from hold valid values. */}
        {(age !== null || bmiValue !== null) && (
          <dl className="card flex flex-col gap-2 bg-bg">
            {age !== null && (
              <div className="flex gap-2">
                <dt className="font-semibold">Umur</dt>
                <dd className="tabular-nums">{age} tahun</dd>
              </div>
            )}
            {bmiValue !== null && (
              <div className="flex gap-2">
                <dt className="font-semibold">IMT</dt>
                <dd className="tabular-nums">
                  {formatDecimal(bmiValue)} ({bmiLabel(bmiValue)})
                </dd>
              </div>
            )}
          </dl>
        )}

        <div role="alert" className="empty:hidden">
          {failure && <FieldError id="profile-save-error" text={failure} />}
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={pending || !online}
          >
            {pending ? "Menyimpan…" : "Simpan profil"}
          </button>
          <button
            type="button"
            className="btn btn-secondary w-full"
            onClick={() => ref.current?.close()}
          >
            Batal
          </button>
        </div>
      </form>
    </dialog>
  );
}

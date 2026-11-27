"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeSlash, WarningCircle } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { signIn } from "@/lib/actions/auth";
import { safeNext } from "@/lib/auth";
import { type LoginInput, loginSchema } from "@/lib/schemas";

export function LoginForm({ next }: { next: string | null }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      setServerError(null);
      const result = await signIn(values);
      if ("ok" in result) {
        // Inside the transition, so the button stays "Sedang masuk…" until the page swaps.
        router.replace(safeNext(next));
        return;
      }
      setServerError(result.error);
      setFocus("password");
    }),
  );

  const usernameError = errors.username?.message;
  const passwordError = errors.password?.message;

  return (
    // method="post": a submit before hydration must not put the password in the URL.
    <form
      onSubmit={onSubmit}
      method="post"
      noValidate
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="username" className="font-semibold">
          Username
        </label>
        <input
          id="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          required
          aria-invalid={usernameError ? true : undefined}
          aria-describedby={usernameError ? "username-error" : undefined}
          className="input"
          {...register("username")}
        />
        {usernameError && (
          <FieldError id="username-error" text={usernameError} />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="font-semibold">
          Password
        </label>
        <div className="flex gap-2">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            enterKeyHint="done"
            required
            aria-invalid={passwordError || serverError ? true : undefined}
            aria-describedby={
              passwordError
                ? "password-error"
                : serverError
                  ? "login-error"
                  : undefined
            }
            className="input min-w-0 flex-1"
            {...register("password")}
          />
          <button
            type="button"
            className="btn btn-secondary shrink-0 px-3"
            aria-pressed={showPassword}
            aria-controls="password"
            onClick={() => setShowPassword((shown) => !shown)}
          >
            {showPassword ? (
              <EyeSlash size={20} weight="bold" aria-hidden="true" />
            ) : (
              <Eye size={20} weight="bold" aria-hidden="true" />
            )}
            Tampilkan
          </button>
        </div>
        {passwordError && (
          <FieldError id="password-error" text={passwordError} />
        )}
      </div>

      <div role="alert" className="empty:hidden">
        {serverError && <FieldError id="login-error" text={serverError} />}
      </div>

      <button
        type="submit"
        className="btn btn-primary w-full"
        disabled={pending}
      >
        {pending ? "Sedang masuk…" : "Masuk"}
      </button>
    </form>
  );
}

function FieldError({ id, text }: { id: string; text: string }) {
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

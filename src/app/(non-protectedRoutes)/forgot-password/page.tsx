"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import * as yup from "yup";

import { FormButton } from "@/components/ui/form-button";
import { FormInput } from "@/components/ui/form-input";
import { Logo } from "@/components/ui/logo";
import {
  useConfirmPasswordResetMutation,
  useRequestPasswordResetMutation,
} from "@/store/api";
import { emailSchema, newPasswordSchema } from "@/utilities/auth-validation";
import { getErrorMessage } from "@/utilities/helpers";

const RESEND_COOLDOWN_SECONDS = 60;
const INVALID_CODE_MESSAGE =
  "That code is invalid or has expired. Request a new one and try again.";
const PRIMARY_BUTTON =
  "bg-gradient-to-r from-[#8a63ff] to-[#6f56f3] text-base hover:from-[#9b7bff] hover:to-[#7b66ff]";

const requestSchema = yup.object({ email: emailSchema }).required();

const confirmSchema = yup
  .object({
    code: yup
      .string()
      .trim()
      .matches(/^\d{6}$/, "Enter the 6-digit code from your email")
      .required("Enter the 6-digit code from your email"),
    password: newPasswordSchema,
    confirmPassword: yup
      .string()
      .required("Confirm your new password")
      .oneOf([yup.ref("password")], "Passwords do not match"),
  })
  .required();

type RequestValues = yup.InferType<typeof requestSchema>;
type ConfirmValues = yup.InferType<typeof confirmSchema>;

type Step = "request" | "confirm" | "done";

function Alert({
  tone,
  children,
}: {
  tone: "error" | "info";
  children: string;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "rounded-lg border border-[#f87171]/50 bg-[#3c1f2a]/60 px-3 py-2 text-sm text-[#fecaca]"
          : "rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300"
      }
    >
      {children}
    </p>
  );
}

function PasswordToggle({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e7893] transition hover:text-[#c3cbe0]"
      aria-label={visible ? "Hide password" : "Show password"}
    >
      {visible ? (
        <EyeOff className="h-5 w-5" aria-hidden />
      ) : (
        <Eye className="h-5 w-5" aria-hidden />
      )}
    </button>
  );
}

function ForgotPasswordFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [requestReset, { isLoading: isRequesting }] =
    useRequestPasswordResetMutation();
  const [confirmReset] = useConfirmPasswordResetMutation();

  const requestForm = useForm<RequestValues>({
    resolver: yupResolver(requestSchema),
    defaultValues: { email: searchParams.get("email") ?? "" },
    mode: "onBlur",
  });

  const confirmForm = useForm<ConfirmValues>({
    resolver: yupResolver(confirmSchema),
    defaultValues: { code: "", password: "", confirmPassword: "" },
    mode: "onBlur",
  });

  useEffect(() => {
    const timer =
      cooldown > 0
        ? setTimeout(() => setCooldown((c) => c - 1), 1000)
        : undefined;
    return () => clearTimeout(timer);
  }, [cooldown]);

  const sendCode = async (target: string) => {
    setError(null);
    setNotice(null);
    try {
      await requestReset({ email: target }).unwrap();
      setEmail(target);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      return true;
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, {
          fallbackMessage: "Unable to send reset code. Please try again.",
        })
      );
      return false;
    }
  };

  const onRequest: SubmitHandler<RequestValues> = async ({ email: value }) => {
    if (await sendCode(value.trim())) {
      confirmForm.reset();
      setStep("confirm");
    }
  };

  const onResend = async () => {
    if (await sendCode(email)) {
      setNotice("A new code is on its way. Check your inbox.");
    }
  };

  const onConfirm: SubmitHandler<ConfirmValues> = async (values) => {
    setError(null);
    setNotice(null);
    try {
      await confirmReset({
        email,
        code: values.code.trim(),
        new_password: values.password,
      }).unwrap();
      setStep("done");
    } catch (err: unknown) {
      const status = (err as { status?: unknown } | null)?.status;
      /** Auth answers a wrong/expired code with a bare 400/404. */
      const invalidCode = status === 400 || status === 404;
      setError(
        invalidCode
          ? INVALID_CODE_MESSAGE
          : getErrorMessage(err, { fallbackMessage: INVALID_CODE_MESSAGE })
      );
    }
  };

  if (step === "done") {
    return (
      <div className="mt-6 md:mt-0">
        <CheckCircle2 className="h-12 w-12 text-emerald-400" aria-hidden />
        <h2 className="mt-4 text-3xl font-semibold leading-tight text-white">
          Password updated
        </h2>
        <p className="mt-2 max-w-sm text-base leading-6 text-[#9da8bf]">
          Your password has been reset. Log in with your new password.
        </p>
        <FormButton
          className={`mt-8 ${PRIMARY_BUTTON}`}
          onClick={() => router.push("/login")}
        >
          Back to Log In
        </FormButton>
      </div>
    );
  }

  if (step === "confirm") {
    const { register, handleSubmit, formState } = confirmForm;
    const { errors, isSubmitting } = formState;
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setNotice(null);
            setStep("request");
          }}
          className="mt-6 inline-flex items-center gap-1 text-sm text-[#8b95ad] transition hover:text-white md:mt-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> Change email
        </button>
        <h2 className="mt-4 text-3xl font-semibold leading-tight text-white">
          Reset your password
        </h2>
        <p className="mt-2 max-w-sm text-base leading-6 text-[#9da8bf]">
          If an account exists for{" "}
          <span className="font-medium text-white">{email}</span>, we sent it a
          6-digit code. Enter it with your new password.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit(onConfirm)}>
          {error && <Alert tone="error">{error}</Alert>}
          {notice && <Alert tone="info">{notice}</Alert>}

          <FormInput
            id="code"
            label="Reset Code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="123456"
            className="tracking-[0.4em]"
            error={errors.code?.message}
            {...register("code")}
          />
          <FormInput
            id="password"
            label="New Password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="••••••••"
            error={errors.password?.message}
            rightAdornment={
              <PasswordToggle
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
              />
            }
            {...register("password")}
          />
          <FormInput
            id="confirmPassword"
            label="Confirm New Password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="••••••••"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />

          <FormButton
            type="submit"
            disabled={isSubmitting}
            className={PRIMARY_BUTTON}
          >
            {isSubmitting ? "Resetting..." : "Reset Password"}
          </FormButton>
        </form>

        <p className="mt-7 text-center text-sm text-[#8b95ad]">
          Didn&apos;t get a code?{" "}
          <button
            type="button"
            onClick={onResend}
            disabled={cooldown > 0 || isRequesting}
            className="text-sm font-medium text-[#7d66ff] transition hover:text-[#9a86ff] disabled:cursor-not-allowed disabled:text-[#5f6983]"
          >
            {isRequesting
              ? "Sending..."
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : "Resend code"}
          </button>
        </p>
      </div>
    );
  }

  const { register, handleSubmit, formState } = requestForm;
  return (
    <div>
      <h2 className="mt-6 text-3xl font-semibold leading-tight text-white md:mt-0">
        Forgot Password
      </h2>
      <p className="mt-2 max-w-sm text-base leading-6 text-[#9da8bf]">
        Enter your account email and we&apos;ll send you a code to reset your
        password.
      </p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit(onRequest)}>
        {error && <Alert tone="error">{error}</Alert>}
        <FormInput
          id="email"
          label="Email Address"
          type="email"
          autoComplete="email"
          placeholder="alex@example.com"
          error={formState.errors.email?.message}
          {...register("email")}
        />
        <FormButton
          type="submit"
          disabled={isRequesting}
          className={PRIMARY_BUTTON}
        >
          {isRequesting ? "Sending..." : "Send Reset Code"}
        </FormButton>
      </form>

      <p className="mt-7 text-center text-sm text-[#8b95ad]">
        Remembered it?{" "}
        <Link
          href="/login"
          className="font-medium text-[#7d66ff] transition hover:text-[#9a86ff]"
        >
          Back to Log In
        </Link>
      </p>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-screen bg-[#030a17] px-4 py-6 text-white sm:px-6 md:px-8 md:py-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[28px] border border-[#12213c] bg-[#050f1f] shadow-[0_30px_70px_rgba(0,0,0,0.5)] md:grid-cols-2">
          <section className="hidden h-full flex-col justify-between border-r border-[#12213c] bg-[radial-gradient(circle_at_top,#3f2f85_0%,#111d35_40%,#050f1f_75%)] p-10 md:flex">
            <div>
              <Logo />
              <h1 className="mt-4 text-3xl font-semibold leading-tight text-white">
                Locked out? Let&apos;s get you back to the music.
              </h1>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#9aa5bc]">
                We&apos;ll email you a one-time code so you can set a new
                password.
              </p>
            </div>
          </section>

          <section className="w-full p-4 sm:p-8 md:p-10">
            <Logo className="md:hidden" />
            <Suspense fallback={null}>
              <ForgotPasswordFlow />
            </Suspense>
          </section>
        </div>
      </div>
    </main>
  );
}

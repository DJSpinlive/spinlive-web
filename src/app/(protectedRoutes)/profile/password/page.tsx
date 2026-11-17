"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import * as yup from "yup";

import { FormButton } from "@/components/ui/form-button";
import { FormInput } from "@/components/ui/form-input";
import { useChangePasswordMutation } from "@/store/api";
import { newPasswordSchema } from "@/utilities/auth-validation";
import { getErrorMessage } from "@/utilities/helpers";

const WRONG_PASSWORD_MESSAGE =
  "Current password is incorrect, or the new password is the same as the old one.";

const schema = yup
  .object({
    oldPassword: yup.string().required("Enter your current password"),
    newPassword: newPasswordSchema.notOneOf(
      [yup.ref("oldPassword")],
      "New password must be different from your current password"
    ),
    confirmPassword: yup
      .string()
      .required("Confirm your new password")
      .oneOf([yup.ref("newPassword")], "Passwords do not match"),
  })
  .required();

type Values = yup.InferType<typeof schema>;

export default function ChangePasswordPage() {
  const [changePassword] = useChangePasswordMutation();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: yupResolver(schema),
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onBlur",
  });

  const onSubmit: SubmitHandler<Values> = async (values) => {
    setError(null);
    try {
      await changePassword({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      }).unwrap();
      reset();
      setDone(true);
    } catch (err: unknown) {
      const status = (err as { status?: unknown } | null)?.status;
      setError(
        status === 400
          ? WRONG_PASSWORD_MESSAGE
          : getErrorMessage(err, {
              fallbackMessage: "Could not change password. Please try again.",
            })
      );
    }
  };

  const toggle = (
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e7893] transition hover:text-[#c3cbe0]"
      aria-label={showPassword ? "Hide passwords" : "Show passwords"}
    >
      {showPassword ? (
        <EyeOff className="h-5 w-5" aria-hidden />
      ) : (
        <Eye className="h-5 w-5" aria-hidden />
      )}
    </button>
  );
  const inputType = showPassword ? "text" : "password";

  return (
    <div className="mx-auto w-full max-w-lg pb-10">
      <div className="mb-6 flex items-center gap-3">
        <Link
          href="/profile"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#1e2536] bg-[#0d1117] transition hover:border-[#2d3548]"
          aria-label="Back to profile"
        >
          <ArrowLeft className="h-5 w-5 text-white" />
        </Link>
        <h1 className="text-xl font-bold text-white">Change password</h1>
      </div>

      {done ? (
        <div className="rounded-2xl border border-[#1e2536] bg-[#0d1117] p-5">
          <CheckCircle2 className="h-10 w-10 text-emerald-400" aria-hidden />
          <h2 className="mt-3 text-lg font-bold text-white">
            Password updated
          </h2>
          <p className="mt-1 text-sm text-[#9da8bf]">
            Your password has been changed. Other devices have been signed out.
          </p>
          <Link
            href="/profile"
            className="mt-5 inline-block rounded-xl bg-[#8b5cf6] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#7c3aed]"
          >
            Back to profile
          </Link>
        </div>
      ) : (
        <form
          className="space-y-5 rounded-2xl border border-[#1e2536] bg-[#0d1117] p-5"
          onSubmit={handleSubmit(onSubmit)}
        >
          <p className="text-sm text-[#9da8bf]">
            Changing your password signs you out on your other devices.
          </p>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-[#f87171]/50 bg-[#3c1f2a]/60 px-3 py-2 text-sm text-[#fecaca]"
            >
              {error}
            </p>
          ) : null}

          <FormInput
            id="oldPassword"
            label="Current Password"
            type={inputType}
            autoComplete="current-password"
            placeholder="••••••••"
            error={errors.oldPassword?.message}
            rightAdornment={toggle}
            {...register("oldPassword")}
          />
          <FormInput
            id="newPassword"
            label="New Password"
            type={inputType}
            autoComplete="new-password"
            placeholder="••••••••"
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          <FormInput
            id="confirmPassword"
            label="Confirm New Password"
            type={inputType}
            autoComplete="new-password"
            placeholder="••••••••"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />

          <FormButton
            type="submit"
            disabled={isSubmitting}
            className="bg-gradient-to-r from-[#8a63ff] to-[#6f56f3] text-base hover:from-[#9b7bff] hover:to-[#7b66ff]"
          >
            {isSubmitting ? "Updating..." : "Update Password"}
          </FormButton>
        </form>
      )}
    </div>
  );
}

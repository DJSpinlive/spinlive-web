"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import * as yup from "yup";

import { VerifyEmailStep } from "@/components/auth/verify-email-step";
import { FormButton } from "@/components/ui/form-button";
import { FormInput } from "@/components/ui/form-input";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import {
  baseSlice,
  useLoginUserMutation,
  useRegisterUserMutation,
} from "@/store/api";
import { useAppDispatch } from "@/store/hooks";
import { refreshTokenSuccess } from "@/store/slices/authSlice";
import { LoginUserResponse, VerifyEmailResponse } from "@/types/auth.types";
import {
  emailSchema,
  newPasswordSchema,
  PASSWORD_RULE_MESSAGE,
} from "@/utilities/auth-validation";
import { setAuthTokensToCookies } from "@/utilities/clientCookies";
import { TERMS_VERSION } from "@/utilities/constants";
import { getErrorMessage } from "@/utilities/helpers";

const NAME_PATTERN = /^[\p{L}][\p{L}'\- ]*$/u;

const signupSchema = yup
  .object({
    firstName: yup
      .string()
      .trim()
      .min(2, "First name must be at least 2 characters")
      .max(80, "First name must be at most 80 characters")
      .matches(NAME_PATTERN, "Use letters, spaces, hyphens, or apostrophes")
      .required("First name is required"),
    lastName: yup
      .string()
      .trim()
      .min(2, "Last name must be at least 2 characters")
      .max(80, "Last name must be at most 80 characters")
      .matches(NAME_PATTERN, "Use letters, spaces, hyphens, or apostrophes")
      .required("Last name is required"),
    email: emailSchema,
    password: newPasswordSchema,
    confirmedAge: yup
      .boolean()
      .oneOf([true], "You must be 18 or older to create an account")
      .required(),
    acceptedTerms: yup
      .boolean()
      .oneOf([true], "Accept the Terms and Privacy Policy to continue")
      .required(),
  })
  .required();

type SignupFormValues = yup.InferType<typeof signupSchema>;

export default function SignupPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [registerUser] = useRegisterUserMutation();
  const [loginUser] = useLoginUserMutation();
  /** Set once sign-up succeeds; switches the page to the OTP step. */
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  /** Kept in memory only, to sign in after the code is verified. */
  const passwordRef = useRef("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: yupResolver(signupSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmedAge: false,
      acceptedTerms: false,
    },
    mode: "onBlur",
  });

  const completeSignUp = (tokens: LoginUserResponse) => {
    /** Clear any cached data from a previous session before switching accounts. */
    dispatch(baseSlice.util.resetApiState());
    setAuthTokensToCookies(tokens);
    dispatch(
      refreshTokenSuccess({
        token: tokens.access_token,
        refreshToken: tokens.refresh_token,
      })
    );
    router.push("/onboarding");
  };

  const onSubmit: SubmitHandler<SignupFormValues> = async (values) => {
    setSubmitError(null);
    try {
      const firstName = values.firstName.trim();
      const lastName = values.lastName.trim();

      const email = values.email.trim();
      const response = await registerUser({
        email,
        password: values.password,
        display_name: `${firstName} ${lastName}`,
        first_name: firstName,
        last_name: lastName,
        terms_version: TERMS_VERSION,
        role: "end_user",
      }).unwrap();

      /** Auth now returns tokens straight from register (no OTP step). */
      const issued = response as Partial<LoginUserResponse>;
      if (issued.access_token && issued.refresh_token) {
        completeSignUp(issued as LoginUserResponse);
        return;
      }
      passwordRef.current = values.password;
      setPendingEmail(response.email || email);
    } catch (error: unknown) {
      setSubmitError(
        getErrorMessage(error, {
          fallbackMessage: "Unable to create account. Please try again.",
        })
      );
    }
  };

  const handleVerified = async (verified: VerifyEmailResponse) => {
    const tokens =
      verified.access_token && verified.refresh_token && verified.user
        ? (verified as LoginUserResponse)
        : await loginUser({
            email: pendingEmail ?? "",
            password: passwordRef.current,
          }).unwrap();
    passwordRef.current = "";
    completeSignUp(tokens);
  };

  return (
    <main className="min-h-screen bg-[#030a17] px-4 py-6 text-white sm:px-6 md:px-8 md:py-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl items-center justify-center">
        <div className="grid w-full overflow-hidden rounded-[28px] border border-[#12213c] bg-[#050f1f] shadow-[0_30px_70px_rgba(0,0,0,0.5)] md:grid-cols-2">
          <section className="hidden h-full flex-col justify-between border-r border-[#12213c] bg-[radial-gradient(circle_at_top,#3f2f85_0%,#111d35_40%,#050f1f_75%)] p-10 md:flex">
            <div>
              <Logo />
              <h1 className="mt-4 text-3xl font-semibold leading-tight text-white">
                Create your account and get started.
              </h1>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#9aa5bc]">
                Join the platform and start connecting with live music
                experiences built for your community.
              </p>
            </div>

            <div className="rounded-2xl border border-[#334060] bg-[#0a1428]/80 p-5">
              <p className="text-sm text-[#bac7de]">
                Already have an account? Sign in and continue your session.
              </p>
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="mt-4 rounded-xl bg-[#7d5ef5] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#8c70ff]"
              >
                Go to login
              </button>
            </div>
          </section>

          <section className="w-full p-4 sm:p-8 md:p-10">
            <Logo className="md:hidden" />

            {pendingEmail ? (
              <VerifyEmailStep
                email={pendingEmail}
                onVerified={handleVerified}
                onBack={() => {
                  passwordRef.current = "";
                  setPendingEmail(null);
                }}
              />
            ) : (
              <>
                <h2 className="mt-6 text-3xl font-semibold leading-tight text-white md:mt-0">
                  Create Account
                </h2>
                <p className="mt-2 max-w-sm text-base leading-6 text-[#9da8bf]">
                  Sign up to unlock your interactive DJ experience.
                </p>

                <form
                  className="mt-8 space-y-5"
                  onSubmit={handleSubmit(onSubmit)}
                >
                  {submitError && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#f87171]/50 bg-[#3c1f2a]/60 px-3 py-2 text-sm text-[#fecaca]"
                    >
                      {submitError}
                    </p>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormInput
                      id="firstName"
                      label="First Name"
                      aria-label="First name"
                      type="text"
                      autoComplete="given-name"
                      placeholder="Alex"
                      error={errors.firstName?.message}
                      {...register("firstName")}
                    />

                    <FormInput
                      id="lastName"
                      label="Last Name"
                      aria-label="Last name"
                      type="text"
                      autoComplete="family-name"
                      placeholder="Johnson"
                      error={errors.lastName?.message}
                      {...register("lastName")}
                    />
                  </div>

                  <FormInput
                    id="email"
                    label="Email Address"
                    aria-label="Email address"
                    type="email"
                    autoComplete="email"
                    placeholder="alex@example.com"
                    error={errors.email?.message}
                    {...register("email")}
                  />

                  <FormInput
                    id="password"
                    label="Password"
                    aria-label="Password"
                    type={isPasswordVisible ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    error={errors.password?.message}
                    rightAdornment={
                      <button
                        type="button"
                        onClick={() =>
                          setIsPasswordVisible((current) => !current)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e7893] transition hover:text-[#c3cbe0]"
                        aria-label={
                          isPasswordVisible ? "Hide password" : "Show password"
                        }
                      >
                        {isPasswordVisible ? (
                          <EyeOff className="h-5 w-5" aria-hidden />
                        ) : (
                          <Eye className="h-5 w-5" aria-hidden />
                        )}
                      </button>
                    }
                    {...register("password")}
                  />
                  {!errors.password ? (
                    <p className="-mt-3 text-xs text-[#6e7893]">
                      {PASSWORD_RULE_MESSAGE}
                    </p>
                  ) : null}

                  <div>
                    <label
                      htmlFor="confirmedAge"
                      className="flex items-start gap-3 text-sm leading-6 text-[#9da8bf]"
                    >
                      <input
                        id="confirmedAge"
                        type="checkbox"
                        className={cn(
                          "mt-1 h-4 w-4 shrink-0 accent-[#7d5ef5]",
                          errors.confirmedAge ? "outline outline-[#f87171]" : ""
                        )}
                        {...register("confirmedAge")}
                      />
                      <span>I confirm I am 18 years of age or older.</span>
                    </label>
                    {errors.confirmedAge ? (
                      <p className="mt-1 text-sm text-[#fca5a5]">
                        {errors.confirmedAge.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="acceptedTerms"
                      className="flex items-start gap-3 text-sm leading-6 text-[#9da8bf]"
                    >
                      <input
                        id="acceptedTerms"
                        type="checkbox"
                        className={cn(
                          "mt-1 h-4 w-4 shrink-0 accent-[#7d5ef5]",
                          errors.acceptedTerms
                            ? "outline outline-[#f87171]"
                            : ""
                        )}
                        {...register("acceptedTerms")}
                      />
                      <span>
                        I agree to the{" "}
                        <Link
                          href="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[#7d66ff] underline-offset-2 hover:underline"
                        >
                          Terms &amp; Conditions
                        </Link>{" "}
                        and{" "}
                        <Link
                          href="/terms#privacy"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[#7d66ff] underline-offset-2 hover:underline"
                        >
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>
                    {errors.acceptedTerms ? (
                      <p className="mt-1 text-sm text-[#fca5a5]">
                        {errors.acceptedTerms.message}
                      </p>
                    ) : null}
                  </div>

                  <FormButton
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-gradient-to-r from-[#8a63ff] to-[#6f56f3] text-base hover:from-[#9b7bff] hover:to-[#7b66ff]"
                  >
                    {isSubmitting ? "Creating account..." : "Create Account"}
                  </FormButton>
                </form>

                <p className="mt-7 text-center text-sm text-[#8b95ad]">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => router.push("/login")}
                    className="text-sm font-medium text-[#7d66ff] transition hover:text-[#9a86ff]"
                  >
                    Log in
                  </button>
                </p>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

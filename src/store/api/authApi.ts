import {
  ChangePasswordRequest,
  LoginUserRequest,
  LoginUserResponse,
  PasswordResetConfirmRequest,
  PasswordResetRequest,
  RefreshTokenResponse,
  RegisterUserRequest,
  RegisterUserResponse,
  ResendVerificationRequest,
  VerifyEmailRequest,
  VerifyEmailResponse,
} from "@/types/auth.types";
import { BASE_PATHS } from "@/utilities";

import { baseSlice } from "./apiSlice";

export const authApi = baseSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    registerUser: builder.mutation<RegisterUserResponse, RegisterUserRequest>({
      query: (body: RegisterUserRequest) => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/register`,
        method: "POST",
        body,
      }),
    }),
    loginUser: builder.mutation<LoginUserResponse, LoginUserRequest>({
      query: (user: LoginUserRequest) => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/login`,
        method: "POST",
        body: user,
      }),
    }),
    verifyEmail: builder.mutation<VerifyEmailResponse, VerifyEmailRequest>({
      query: (body: VerifyEmailRequest) => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/verify-email`,
        method: "POST",
        body,
      }),
    }),
    resendVerification: builder.mutation<void, ResendVerificationRequest>({
      query: (body: ResendVerificationRequest) => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/resend-verification`,
        method: "POST",
        body,
      }),
    }),
    requestPasswordReset: builder.mutation<
      { detail?: string },
      PasswordResetRequest
    >({
      query: (body) => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/forgot-password/request`,
        method: "POST",
        body,
      }),
    }),
    confirmPasswordReset: builder.mutation<
      { detail?: string },
      PasswordResetConfirmRequest
    >({
      query: (body) => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/forgot-password/confirm`,
        method: "POST",
        body,
      }),
    }),
    /** 400 for a wrong or unchanged old password. */
    changePassword: builder.mutation<
      { detail?: string },
      ChangePasswordRequest
    >({
      query: (body) => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/reset-password`,
        method: "POST",
        body,
      }),
    }),
    logoutUser: builder.mutation<void, void>({
      query: () => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/logout`,
        method: "POST",
      }),
    }),
    refreshToken: builder.mutation<
      RefreshTokenResponse,
      { refresh_token: string }
    >({
      query: ({ refresh_token: refreshToken }) => ({
        url: `${BASE_PATHS.AUTH_SERVICE}/refresh`,
        method: "POST",
        body: { refresh_token: refreshToken },
      }),
    }),
  }),
});

export const {
  useRegisterUserMutation,
  useLoginUserMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useLogoutUserMutation,
  useRequestPasswordResetMutation,
  useConfirmPasswordResetMutation,
  useChangePasswordMutation,
} = authApi;

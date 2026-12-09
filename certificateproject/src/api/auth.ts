import { useMutation, useQueryClient } from "@tanstack/react-query";
import { http, unwrap } from "@/lib/http";
import { setSession } from "@/lib/session";
import type { User } from "@/types/api";

// ---------------------------------------------------------------- types

export interface SignupInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  userObj: User;
  pendingApplication: boolean;
}

export interface ResetPasswordInput {
  email: string;
  otp: string;
  password: string;
  confirmPassword: string;
}

export interface ChangePasswordInput {
  oldPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

// ---------------------------------------------------------------- requests  (/auth/*)

export const authApi = {
  signup: (input: SignupInput) =>
    unwrap<{ userId: string; email: string }>(http.post("/auth/signup", input)),

  /** Signs in and stores the session. */
  login: async (input: LoginInput) => {
    const result = await unwrap<LoginResult>(http.post("/auth/login", input));
    setSession(result.token, result.userObj);
    return result;
  },

  verifyEmail: (input: { email: string; otp: string }) => unwrap<unknown>(http.post("/auth/email/verify", input)),
  requestEmailVerification: (input?: { email: string }) =>
    unwrap<{ userId: string; email: string }>(http.post("/auth/email/request-verification", input)),

  verifyPhone: (input: { otp: string }) => unwrap<unknown>(http.post("/auth/phone/verify", input)),
  requestPhoneVerification: () => unwrap<unknown>(http.post("/auth/phone/request-verification")),

  forgotPassword: (input: { email: string }) => unwrap<{ email: string }>(http.post("/auth/forgot-password", input)),
  resetPassword: (input: ResetPasswordInput) => unwrap<unknown>(http.post("/auth/reset-password", input)),
  resendOtp: (input: { email: string }) => unwrap<unknown>(http.post("/auth/resend-otp", input)),
  changePassword: (input: ChangePasswordInput) => unwrap<unknown>(http.post("/auth/change-password", input)),
};

// ---------------------------------------------------------------- hooks

export const useSignup = () => useMutation({ mutationFn: authApi.signup });
/** Drops cached data from any previous account, so it never shows for the new one. */
export const useLogin = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: authApi.login, onSuccess: () => queryClient.removeQueries() });
};
export const useVerifyEmail = () => useMutation({ mutationFn: authApi.verifyEmail });
export const useRequestEmailVerification = () =>
  useMutation({ mutationFn: (input: { email: string } | undefined) => authApi.requestEmailVerification(input) });
export const useVerifyPhone = () => useMutation({ mutationFn: authApi.verifyPhone });
export const useRequestPhoneVerification = () => useMutation({ mutationFn: authApi.requestPhoneVerification });
export const useForgotPassword = () => useMutation({ mutationFn: authApi.forgotPassword });
export const useResetPassword = () => useMutation({ mutationFn: authApi.resetPassword });
export const useResendOtp = () => useMutation({ mutationFn: authApi.resendOtp });
export const useChangePassword = () => useMutation({ mutationFn: authApi.changePassword });

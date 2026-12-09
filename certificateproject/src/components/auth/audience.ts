import { useChangePassword, useForgotPassword, useResendOtp, useResetPassword } from "@/api/auth";
import {
  useAdminChangePassword,
  useAdminForgotPassword,
  useAdminResendOtp,
  useAdminResetPassword,
} from "@/api/admin";

/**
 * The password pages are shared by applicants (/auth/*) and staff (/admin/*).
 * This says which endpoints and routes each one uses.
 */
export type Audience = "applicant" | "staff";

export const AUDIENCE_ROUTES = {
  applicant: { login: "/login", forgot: "/forgot-password", reset: "/resetpassword", home: "/dashboard" },
  staff: { login: "/official", forgot: "/officialforgotpassword", reset: "/officialresetpassword", home: "/officialscreen" },
} as const satisfies Record<Audience, Record<string, string>>;

// Each pair has the same input and result types, so either can be called the same way.
export const useForgotPasswordFor = (audience: Audience) => {
  const applicant = useForgotPassword();
  const staff = useAdminForgotPassword();
  return audience === "staff" ? staff : applicant;
};

export const useResetPasswordFor = (audience: Audience) => {
  const applicant = useResetPassword();
  const staff = useAdminResetPassword();
  return audience === "staff" ? staff : applicant;
};

export const useResendOtpFor = (audience: Audience) => {
  const applicant = useResendOtp();
  const staff = useAdminResendOtp();
  return audience === "staff" ? staff : applicant;
};

export const useChangePasswordFor = (audience: Audience) => {
  const applicant = useChangePassword();
  const staff = useAdminChangePassword();
  return audience === "staff" ? staff : applicant;
};

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, unwrap } from "@/lib/http";
import { setSession } from "@/lib/session";
import { queryKeys } from "./queryKeys";
import type { Admin, Application, ApplicationFilters, ApplicationSummary, AuditLog } from "@/types/api";
import type { ChangePasswordInput, ResetPasswordInput } from "./auth";

// ---------------------------------------------------------------- types

export interface RegisterAdminInput {
  firstName: string;
  lastName: string;
  email: string;
  position: string;
  staffID: string;
  lga: string;
  phone: string;
}

/** The backend refuses shorter rejection reasons (400). */
export const MIN_REJECTION_REASON = 10;

/** Approve with no reason, or reject with a required reason. */
export type ReviewApplicationInput =
  | { id: string; approve: true }
  | { id: string; approve: false; rejectionReason: string };

export interface ApplicationReportInput {
  email: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  state?: string;
  lga?: string;
}

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface AuditLogParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
}

export interface FirstLoginPasswordInput {
  email: string;
  /** The password that was emailed to them. */
  oldPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

/** Fields a super admin can change on a staff member; send only the changed ones. */
export type UpdateStaffInput = Partial<RegisterAdminInput>;

export interface StaffListParams {
  page?: number;
  /** At most 100. */
  limit?: number;
  lga?: string;
}

/** Login refuses staff who still have their emailed password (400, no token). */
export const PASSWORD_CHANGE_REQUIRED = "PASSWORD_CHANGE_REQUIRED";

export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

/** Leaves out blank filters so the API doesn't receive `lga=` and the like. */
const dropEmpty = <T extends object>(params: T): Partial<T> =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "" && value !== undefined && value !== null)) as Partial<T>;

/** UNCONFIRMED: list endpoints have no example response; screens fall back across several shapes. */
const pickApplications = (data: unknown): Application[] => {
  if (Array.isArray(data)) return data as Application[];
  const record = (data ?? {}) as Record<string, unknown>;
  const list = record.applications ?? record.approvedApplications ?? record.data;
  return Array.isArray(list) ? (list as Application[]) : [];
};

// ---------------------------------------------------------------- requests  (/admin/*)

export const adminApi = {
  /** Signs in an admin or super admin and stores the session. */
  login: async (input: { email: string; password: string }) => {
    const result = await unwrap<{ token: string; admin: Admin }>(http.post("/admin/login", input));
    setSession(result.token, result.admin);
    return result;
  },
  register: (input: RegisterAdminInput) => unwrap<{ adminId: string }>(http.post("/admin/signup", input)),

  /** First sign-in: replaces the emailed password. No token needed; sign in normally afterwards. */
  firstLoginChangePassword: (input: FirstLoginPasswordInput) =>
    unwrap<{ email: string }>(http.post("/admin/first-login/change-password", input)),

  changePassword: (input: ChangePasswordInput) =>
    unwrap<{ email: string }>(http.post("/admin/change-password", input)),
  forgotPassword: (input: { email: string }) => unwrap<unknown>(http.post("/admin/forgot-password", input)),
  resetPassword: (input: ResetPasswordInput) => unwrap<unknown>(http.post("/admin/reset-password", input)),
  resendOtp: (input: { email: string }) => unwrap<unknown>(http.post("/admin/resend-otp", input)),

  applicationsByStatus: async (status: ReviewStatus) =>
    pickApplications(await unwrap<unknown>(http.get(`/admin/applications/${status}`))),
  /** Filtered list (`data.data` holds the rows). */
  applications: async (filters: ApplicationFilters) =>
    pickApplications(await unwrap<unknown>(http.get("/admin/applications", { params: dropEmpty(filters) }))),
  application: async (id: string) => {
    const data = await unwrap<{ application?: Application } | Application>(
      http.get(`/admin/application/${encodeURIComponent(id)}`)
    );
    return ("application" in data && data.application ? data.application : data) as Application;
  },
  /** `rejectionReason` is sent only when rejecting, and a rejection without one is refused. */
  reviewApplication: async (input: ReviewApplicationInput) => {
    let body: { rejectionReason?: string } = {};
    if (!input.approve) {
      const rejectionReason = input.rejectionReason.trim();
      if (rejectionReason.length < MIN_REJECTION_REASON) {
        throw new Error(`A rejection reason of at least ${MIN_REJECTION_REASON} characters is required.`);
      }
      body = { rejectionReason };
    }
    return unwrap<unknown>(
      http.post(`/admin/application/${encodeURIComponent(input.id)}`, body, { params: { approve: input.approve } })
    );
  },

  summary: async (params: { state?: string; lga?: string }) =>
    (await unwrap<{ summary: ApplicationSummary }>(http.get("/admin/summary/application", { params }))).summary,
  /** Emails the report to `email`. */
  downloadReport: (input: ApplicationReportInput) => unwrap<unknown>(http.post("/admin/download/application", input)),

  /** LGA staff, paginated: `{ data, total, page, limit }`. Super admin only. */
  staff: async (params: StaffListParams): Promise<Page<Admin>> => {
    const result = await unwrap<Partial<Page<Admin>>>(http.get("/admin/admins", { params: dropEmpty(params) }));
    return {
      data: result.data ?? [],
      total: result.total ?? 0,
      page: result.page ?? params.page ?? 1,
      limit: result.limit ?? params.limit ?? 10,
    };
  },
  updateStaff: async ({ id, input }: { id: string; input: UpdateStaffInput }) =>
    (await unwrap<{ admin: Admin }>(http.patch(`/admin/admins/${encodeURIComponent(id)}`, dropEmpty(input)))).admin,
  /** They can't sign in afterwards and their current session stops working. */
  removeStaff: (id: string) => unwrap<unknown>(http.delete(`/admin/admins/${encodeURIComponent(id)}`)),

  /** Paginated: `{ data, total, page, limit }`. */
  auditLogs: async (params: AuditLogParams): Promise<Page<AuditLog>> => {
    const result = await unwrap<Partial<Page<AuditLog>> | AuditLog[]>(http.get("/admin/audit-logs", { params: dropEmpty(params) }));
    if (Array.isArray(result)) return { data: result, total: result.length, page: 1, limit: result.length };
    return {
      data: result.data ?? [],
      total: result.total ?? 0,
      page: result.page ?? params.page ?? 1,
      limit: result.limit ?? params.limit ?? 20,
    };
  },
};

// ---------------------------------------------------------------- hooks

/** Drops cached data from any previous account, so it never shows for the new one. */
export const useAdminLogin = () => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: adminApi.login, onSuccess: () => queryClient.removeQueries() });
};
export const useRegisterAdmin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminApi.register,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.staffAll }),
  });
};
export const useAdminChangePassword = () => useMutation({ mutationFn: adminApi.changePassword });
export const useFirstLoginChangePassword = () => useMutation({ mutationFn: adminApi.firstLoginChangePassword });

export const useStaffList = (params: StaffListParams) =>
  useQuery({ queryKey: queryKeys.admin.staff(params), queryFn: () => adminApi.staff(params), placeholderData: keepPreviousData });

const useStaffMutation = <TInput>(mutationFn: (input: TInput) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.staffAll }) });
};
export const useUpdateStaff = () => useStaffMutation(adminApi.updateStaff);
export const useRemoveStaff = () => useStaffMutation(adminApi.removeStaff);
export const useAdminForgotPassword = () => useMutation({ mutationFn: adminApi.forgotPassword });
export const useAdminResetPassword = () => useMutation({ mutationFn: adminApi.resetPassword });
export const useAdminResendOtp = () => useMutation({ mutationFn: adminApi.resendOtp });

export const useApplicationsByStatus = (status: ReviewStatus) =>
  useQuery({ queryKey: queryKeys.admin.applicationsByStatus(status), queryFn: () => adminApi.applicationsByStatus(status) });

export const useAdminApplications = (filters: ApplicationFilters, enabled = true) =>
  useQuery({
    queryKey: queryKeys.admin.applications(filters),
    queryFn: () => adminApi.applications(filters),
    enabled,
    placeholderData: keepPreviousData,
  });

export const useAdminApplication = (id: string | undefined) =>
  useQuery({
    queryKey: queryKeys.admin.application(id ?? ""),
    queryFn: () => adminApi.application(id!),
    enabled: Boolean(id),
  });

export const useReviewApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminApi.reviewApplication,
    // Approving issues a certificate, and both outcomes change the application's status.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.certificates.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.applications.all }),
      ]),
  });
};

export const useApplicationSummary = (params: { state?: string; lga?: string }) =>
  useQuery({
    queryKey: queryKeys.admin.summary(params),
    queryFn: () => adminApi.summary(dropEmpty(params)),
    placeholderData: keepPreviousData,
  });

export const useDownloadApplicationReport = () => useMutation({ mutationFn: adminApi.downloadReport });

export const useAuditLogs = (params: AuditLogParams, enabled = true) =>
  useQuery({
    queryKey: queryKeys.admin.auditLogs(params),
    queryFn: () => adminApi.auditLogs(params),
    enabled,
    placeholderData: keepPreviousData,
  });

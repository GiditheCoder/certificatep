import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, unwrap } from "@/lib/http";
import { queryKeys } from "./queryKeys";
import type { Certificate, PaymentMethod, VerificationPayment, VerifiedCertificate } from "@/types/api";

const pickCertificate = (data: { certificate?: Certificate } | Certificate): Certificate =>
  ("certificate" in data && data.certificate ? data.certificate : data) as Certificate;

const pickCertificates = (data: { certificates?: Certificate[]; data?: Certificate[] } | Certificate[]): Certificate[] =>
  Array.isArray(data) ? data : (data.certificates ?? data.data ?? []);

/** Verification endpoints return `{ certificate }` or the certificate itself. */
const pickVerified = (data: { certificate?: VerifiedCertificate } | VerifiedCertificate): VerifiedCertificate =>
  ("certificate" in data && data.certificate ? data.certificate : data) as VerifiedCertificate;

// ---------------------------------------------------------------- requests  (/certificate*)

export const certificatesApi = {
  listMine: async () => pickCertificates(await unwrap(http.get("/certificates"))),
  listForAdmin: async () => pickCertificates(await unwrap(http.get("/certificates/admin"))),

  get: async (id: string) => pickCertificate(await unwrap(http.get(`/certificate/${encodeURIComponent(id)}`))),
  getForAdmin: async (id: string) =>
    pickCertificate(await unwrap(http.get(`/certificate/admin/${encodeURIComponent(id)}`))),
  /** Same path shape as `get`: the backend resolves the user's certificate by application id. */
  getByApplication: async (applicationId: string) =>
    pickCertificate(await unwrap(http.get(`/certificate/${encodeURIComponent(applicationId)}`))),

  /**
   * Starts payment for a verification code sent to `email`, the same way as the application payment:
   * ONLINE returns txRef and paymentLink, TRANSFER returns certificateId and paymentData; both return amount.
   */
  requestVerificationCode: ({ certificateId, email, paymentMethod }: {
    certificateId: string;
    email: string;
    paymentMethod: PaymentMethod;
  }) =>
    unwrap<VerificationPayment>(
      http.post(`/certificate/request-verification/${encodeURIComponent(certificateId)}`, { email, paymentMethod })
    ),

  /** Public: checks a one-time verification code. */
  verifyCode: async (code: string) =>
    pickVerified(await unwrap(http.get("/certificate/verify", { params: { code } }))),
  /** Public: checks the hash encoded in a certificate's QR code. */
  verifyHash: async (hash: string) =>
    pickVerified(await unwrap(http.get(`/certificate/verify-hash/${encodeURIComponent(hash)}`))),
  nullifyVerification: (ref: string) =>
    unwrap<unknown>(http.delete("/certificate/nullify-verification", { params: { ref } })),

  revoke: ({ id, revocationReason }: { id: string; revocationReason: string }) =>
    unwrap<unknown>(http.put(`/certificate/revoke/${encodeURIComponent(id)}`, { revocationReason })),
};

// ---------------------------------------------------------------- hooks

export const useMyCertificates = () =>
  useQuery({ queryKey: queryKeys.certificates.mine(), queryFn: certificatesApi.listMine });

export const useAdminCertificates = () =>
  useQuery({ queryKey: queryKeys.certificates.adminList(), queryFn: certificatesApi.listForAdmin });

export const useCertificate = (id: string | undefined) =>
  useQuery({
    queryKey: queryKeys.certificates.detail(id ?? ""),
    queryFn: () => certificatesApi.get(id!),
    enabled: Boolean(id),
  });

export const useAdminCertificate = (id: string | undefined) =>
  useQuery({
    queryKey: queryKeys.certificates.adminDetail(id ?? ""),
    queryFn: () => certificatesApi.getForAdmin(id!),
    enabled: Boolean(id),
  });

export const useCertificateByApplication = (applicationId: string | undefined) =>
  useQuery({
    queryKey: queryKeys.certificates.byApplication(applicationId ?? ""),
    queryFn: () => certificatesApi.getByApplication(applicationId!),
    enabled: Boolean(applicationId),
  });

/** A mutation, not a query: codes are single-use, so a repeat check must hit the server. */
export const useVerifyCertificateCode = () => useMutation({ mutationFn: certificatesApi.verifyCode });

export const useVerifyCertificateHash = (hash: string | undefined) =>
  useQuery({
    queryKey: queryKeys.certificates.verifyHash(hash ?? ""),
    queryFn: () => certificatesApi.verifyHash(hash!),
    enabled: Boolean(hash),
    retry: false,
  });

export const useRequestVerificationCode = () => useMutation({ mutationFn: certificatesApi.requestVerificationCode });
export const useNullifyVerification = () => useMutation({ mutationFn: certificatesApi.nullifyVerification });

export const useRevokeCertificate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: certificatesApi.revoke,
    // Revoking also changes the staff application lists and summary counts.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.certificates.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
      ]),
  });
};

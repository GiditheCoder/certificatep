import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, unwrap } from "@/lib/http";
import { queryKeys } from "./queryKeys";
import type { Certificate, PaymentInitiation } from "@/types/api";

const pickCertificate = (data: { certificate?: Certificate } | Certificate): Certificate =>
  ("certificate" in data && data.certificate ? data.certificate : data) as Certificate;

const pickCertificates = (data: { certificates?: Certificate[] } | Certificate[]): Certificate[] =>
  Array.isArray(data) ? data : (data.certificates ?? []);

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
   * Starts payment for a verification code sent to `email`.
   * `transfer: true` uses the partner (bank transfer) endpoint. UNCONFIRMED response shape.
   */
  requestVerificationCode: ({ certificateId, email, transfer = false }: {
    certificateId: string;
    email: string;
    transfer?: boolean;
  }) =>
    unwrap<Partial<PaymentInitiation> & Record<string, unknown>>(
      http.post(
        `/certificate/${transfer ? "partner/" : ""}request-verification/${encodeURIComponent(certificateId)}`,
        { email }
      )
    ),

  verifyCode: (code: string) => unwrap<{ ref: string }>(http.get("/certificate/verify", { params: { code } })),
  verifyHash: (hash: string) => unwrap<unknown>(http.get(`/certificate/verify-hash/${encodeURIComponent(hash)}`)),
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

export const useVerifyCertificateCode = (code: string | undefined) =>
  useQuery({
    queryKey: queryKeys.certificates.verifyCode(code ?? ""),
    queryFn: () => certificatesApi.verifyCode(code!),
    enabled: Boolean(code),
  });

export const useVerifyCertificateHash = (hash: string | undefined) =>
  useQuery({
    queryKey: queryKeys.certificates.verifyHash(hash ?? ""),
    queryFn: () => certificatesApi.verifyHash(hash!),
    enabled: Boolean(hash),
  });

export const useRequestVerificationCode = () => useMutation({ mutationFn: certificatesApi.requestVerificationCode });
export const useNullifyVerification = () => useMutation({ mutationFn: certificatesApi.nullifyVerification });

export const useRevokeCertificate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: certificatesApi.revoke,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.certificates.all }),
  });
};

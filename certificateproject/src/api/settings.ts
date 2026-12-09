import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, toFormData, unwrap } from "@/lib/http";
import { env } from "@/config/env";
import { queryKeys } from "./queryKeys";
import type { PaymentSettings } from "@/types/api";

/** Multipart field the backend expects the logo under. */
const LOGO_FIELD = "logo";

/**
 * GET /lga-logo/:lga answers either with the image itself or with JSON holding a URL
 * (see LgaLogo.jsx). Returns a URL usable in <img src>, or null when no logo is stored.
 * Blob URLs returned here must be revoked by the caller.
 */
const fetchLgaLogoUrl = async (lga: string): Promise<string | null> => {
  const response = await http.get<Blob>(`/lga-logo/${encodeURIComponent(lga)}`, { responseType: "blob" });
  const contentType = String(response.headers["content-type"] ?? response.data.type ?? "").toLowerCase();
  if (contentType.startsWith("image/")) return URL.createObjectURL(response.data);

  const payload = JSON.parse(await response.data.text()) as Record<string, unknown> & {
    data?: Record<string, unknown>;
  };
  const logo = payload.data?.logoUrl ?? payload.data?.logo ?? payload.logoUrl ?? payload.logo ?? payload.url;
  if (typeof logo !== "string" || !logo.trim()) return null;
  return /^(https?:|data:|blob:)/i.test(logo) ? logo : new URL(logo, `${env.apiBaseUrl}/`).toString();
};

// ---------------------------------------------------------------- requests  (/settings/*, /lga-logo/*)

export const settingsApi = {
  getFees: () => unwrap<PaymentSettings>(http.get("/settings/payment")),
  updateFees: (input: PaymentSettings) => unwrap<PaymentSettings>(http.patch("/settings/payment", input)),

  getLgaLogoUrl: fetchLgaLogoUrl,
  uploadLgaLogo: ({ lga, file }: { lga: string; file: File }) =>
    unwrap<unknown>(http.patch(`/lga-logo/${encodeURIComponent(lga)}`, toFormData({ [LOGO_FIELD]: file }, [LOGO_FIELD]))),
  deleteLgaLogo: (lga: string) => unwrap<unknown>(http.delete(`/lga-logo/${encodeURIComponent(lga)}`)),
};

// ---------------------------------------------------------------- hooks

export const useFees = () => useQuery({ queryKey: queryKeys.settings.fees, queryFn: settingsApi.getFees });

export const useUpdateFees = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.updateFees,
    onSuccess: (fees) => queryClient.setQueryData(queryKeys.settings.fees, fees),
  });
};

export const useLgaLogoUrl = (lga: string | undefined) =>
  useQuery({
    queryKey: queryKeys.settings.lgaLogo(lga ?? ""),
    queryFn: () => settingsApi.getLgaLogoUrl(lga!),
    enabled: Boolean(lga),
    staleTime: 5 * 60_000,
  });

export const useUploadLgaLogo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.uploadLgaLogo,
    onSuccess: (_data, { lga }) => queryClient.invalidateQueries({ queryKey: queryKeys.settings.lgaLogo(lga) }),
  });
};

export const useDeleteLgaLogo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsApi.deleteLgaLogo,
    onSuccess: (_data, lga) => queryClient.invalidateQueries({ queryKey: queryKeys.settings.lgaLogo(lga) }),
  });
};

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, toFormData, unwrap } from "@/lib/http";
import { queryKeys } from "./queryKeys";
import type { Signatory, SignatoryInput } from "@/types/api";

const FILE_FIELDS = ["chairmanSignature", "secretarySignature"] as const;

// ---------------------------------------------------------------- requests  (/signatory/*)

export const signatoryApi = {
  get: (lga: string) => unwrap<Signatory>(http.get(`/signatory/${encodeURIComponent(lga)}`)),
  register: (input: SignatoryInput) => unwrap<Signatory>(http.post("/signatory", toFormData(input, FILE_FIELDS))),
  update: (input: SignatoryInput) => unwrap<Signatory>(http.put("/signatory", toFormData(input, FILE_FIELDS))),
  remove: (lga: string) => unwrap<unknown>(http.delete(`/signatory/${encodeURIComponent(lga)}`)),
};

// ---------------------------------------------------------------- hooks

export const useSignatory = (lga: string | undefined) =>
  useQuery({
    queryKey: queryKeys.signatory.byLga(lga ?? ""),
    queryFn: () => signatoryApi.get(lga!),
    enabled: Boolean(lga),
  });

const useSignatoryMutation = <TInput>(
  mutationFn: (input: TInput) => Promise<unknown>,
  lgaOf: (input: TInput) => string
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (_data, input) => queryClient.invalidateQueries({ queryKey: queryKeys.signatory.byLga(lgaOf(input)) }),
  });
};

export const useRegisterSignatory = () => useSignatoryMutation(signatoryApi.register, (input) => input.lga);
export const useUpdateSignatory = () => useSignatoryMutation(signatoryApi.update, (input) => input.lga);
export const useDeleteSignatory = () => useSignatoryMutation(signatoryApi.remove, (lga) => lga);

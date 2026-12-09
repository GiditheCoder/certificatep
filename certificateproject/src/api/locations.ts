import { useQuery } from "@tanstack/react-query";
import { http, unwrap } from "@/lib/http";
import { queryKeys } from "./queryKeys";

// Reference data that practically never changes: cache it for the session.
const STATIC = { staleTime: Infinity, gcTime: Infinity } as const;

export const locationsApi = {
  states: () => unwrap<string[]>(http.get("/states")),
  lgas: async (state: string) => (await unwrap<{ lgas: string[] }>(http.get("/lgas", { params: { state } }))).lgas ?? [],
};

export const useStates = () => useQuery({ queryKey: queryKeys.locations.states, queryFn: locationsApi.states, ...STATIC });

export const useLgas = (state: string | undefined) =>
  useQuery({
    queryKey: queryKeys.locations.lgas(state ?? ""),
    queryFn: () => locationsApi.lgas(state!),
    enabled: Boolean(state),
    ...STATIC,
  });

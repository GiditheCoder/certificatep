import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, toFormData, unwrap } from "@/lib/http";
import { queryKeys } from "./queryKeys";
import type {
  Application,
  ApplicationInput,
  PaymentInitiation,
  PaymentMethod,
} from "@/types/api";

const FILE_FIELDS = ["passport", "docFromCommunityHead"] as const;

// ---------------------------------------------------------------- requests  (/application/*)

export const applicationsApi = {
  listMine: async () =>
    (await unwrap<{ applications: Application[] }>(http.get("/application")))
      .applications ?? [],

  get: async (id: string) =>
    (
      await unwrap<{ application: Application }>(
        http.get(`/application/${encodeURIComponent(id)}`),
      )
    ).application,

  /** Creates the application with status "pending_payment". */
  create: async (input: ApplicationInput) =>
    (
      await unwrap<{ application: Application }>(
        http.post("/application", toFormData(input, FILE_FIELDS)),
      )
    ).application,

  /**
   * PATCH /application/:id: multipart like create, but only the changed fields are needed.
   * The backend accepts it only before the application is paid for. Files are only sent
   * when a new one was picked.
   */
  update: async (id: string, input: ApplicationInput) =>
    (
      await unwrap<{ application: Application }>(
        http.patch(
          `/application/${encodeURIComponent(id)}`,
          toFormData(input, FILE_FIELDS),
        ),
      )
    ).application,

  /**
   * Sends a rejected (already paid) application back for review after the applicant fixed it.
   * NOTE: requested from the backend; not live yet.
   */
  resubmit: (id: string) =>
    unwrap<unknown>(http.post(`/application/${encodeURIComponent(id)}/resubmit`)),

  pay: (id: string, paymentMethod: PaymentMethod) =>
    unwrap<PaymentInitiation>(
      http.post(`/application/${encodeURIComponent(id)}/payment`, {
        paymentMethod,
      }),
    ),
};

/** The most recently updated application still waiting for payment (i.e. still editable). */
export const findResumableApplication = (
  applications: readonly Application[],
): Application | null =>
  [...applications]
    .filter((app) => app.status === "pending_payment")
    .sort(
      (a, b) =>
        Date.parse(b.updatedAt ?? b.createdAt) -
        Date.parse(a.updatedAt ?? a.createdAt),
    )[0] ?? null;

// ---------------------------------------------------------------- hooks

export const useMyApplications = () =>
  useQuery({
    queryKey: queryKeys.applications.mine(),
    queryFn: applicationsApi.listMine,
  });

export const useApplication = (id: string | undefined) =>
  useQuery({
    queryKey: queryKeys.applications.detail(id ?? ""),
    queryFn: () => applicationsApi.get(id!),
    enabled: Boolean(id),
  });

export const useCreateApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: applicationsApi.create,
    onSuccess: (application) => {
      queryClient.setQueryData(
        queryKeys.applications.detail(application._id),
        application,
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.applications.mine(),
      });
    },
  });
};

export const useUpdateApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ApplicationInput }) =>
      applicationsApi.update(id, input),
    onSuccess: (application) => {
      queryClient.setQueryData(
        queryKeys.applications.detail(application._id),
        application,
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.applications.mine(),
      });
    },
  });
};

export const usePayForApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      paymentMethod,
    }: {
      id: string;
      paymentMethod: PaymentMethod;
    }) => applicationsApi.pay(id, paymentMethod),
    // Starting a payment can change the application's status and payment details.
    onSettled: (_data, _error, { id }) =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.applications.detail(id),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.applications.mine(),
        }),
      ]),
  });
};

export const useResubmitApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: applicationsApi.resubmit,
    onSuccess: (_data, id) =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.applications.detail(id),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.applications.mine(),
        }),
      ]),
  });
};

/** Unpaid applications can be edited before payment; rejected ones can be fixed and resubmitted. */
export const isEditableApplication = (app: Pick<Application, "status">) =>
  app.status === "pending_payment" || app.status === "rejected";

/** Refetches the applicant's applications after a payment confirmed outside a mutation. */
export const useRefreshApplications = () => {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.all }),
    [queryClient],
  );
};

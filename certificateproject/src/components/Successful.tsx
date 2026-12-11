import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock3, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { queryKeys } from "@/api/queryKeys";
import { transactionsApi } from "@/api/transactions";
import { forgetPayment, readPayment } from "@/lib/pendingPayment";
import { isAuthenticated } from "@/lib/session";

/**
 * Flutterwave's webhook usually arrives a few seconds after the redirect, so check every 3 s at
 * first, then every 10 s (as the bank-transfer page does) until the backend gives a final status.
 */
const FAST_POLL_MS = 3_000;
const SLOW_POLL_MS = 10_000;
const FAST_FOR_MS = 90_000;
/** How long "Payment successful" shows before the page moves on to the dashboard. */
const REDIRECT_AFTER_MS = 3_000;

type Outcome = "confirming" | "success" | "cancelled" | "failed" | "unconfirmed";

const SUCCESS_STATUSES = ["successful", "success", "completed"];

/**
 * Where online payments return (Flutterwave adds ?status=&tx_ref=&transaction_id=, cancelled
 * payments included) and where a confirmed bank transfer continues to. Flutterwave's status alone
 * isn't trusted: the page waits for the backend to record the payment before showing success.
 */
const Successful = () => {
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const flutterwaveStatus = params.get("status")?.toLowerCase() ?? null;
  const txRef = params.get("tx_ref");
  const [payment] = useState(() => readPayment(txRef));
  const [slow, setSlow] = useState(false);

  // Without ?status= the page was opened after a bank transfer the transfer page already confirmed.
  const reportedPaid = flutterwaveStatus === null || SUCCESS_STATUSES.includes(flutterwaveStatus);
  const canCheck = flutterwaveStatus !== null && reportedPaid && Boolean(payment) && isAuthenticated();

  const check = useQuery({
    queryKey: ["payment-result", payment?.source, payment?.sourceId, txRef],
    queryFn: () => transactionsApi.check({ sourceId: payment!.sourceId, source: payment!.source }),
    enabled: canCheck,
    retry: false,
    gcTime: 0,
    // Keep checking while the applicant looks at another tab, until the status is final.
    refetchIntervalInBackground: true,
    refetchInterval: (query) =>
      query.state.data?.status === "pending" || query.state.error ? (slow ? SLOW_POLL_MS : FAST_POLL_MS) : false,
  });

  useEffect(() => {
    if (!canCheck) return undefined;
    const timer = window.setTimeout(() => setSlow(true), FAST_FOR_MS);
    return () => window.clearTimeout(timer);
  }, [canCheck]);

  const backendStatus = check.data?.status;
  const outcome: Outcome =
    flutterwaveStatus === "cancelled"
      ? "cancelled"
      : !reportedPaid || backendStatus === "failed" || backendStatus === "expired"
        ? "failed"
        : flutterwaveStatus === null || backendStatus === "completed"
          ? "success"
          : canCheck
            ? "confirming"
            : "unconfirmed";

  useEffect(() => {
    if (outcome !== "success" && outcome !== "cancelled" && outcome !== "failed") return;
    forgetPayment();
    void queryClient.invalidateQueries({ queryKey: queryKeys.applications.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.certificates.all });
  }, [outcome, queryClient]);

  // Once confirmed, move on to the dashboard by itself.
  useEffect(() => {
    if (outcome !== "success") return undefined;
    const timer = window.setTimeout(() => navigate("/dashboard", { replace: true }), REDIRECT_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [outcome, navigate]);

  const forCertificate = payment?.source === "certificate";
  const content: Record<Outcome, { icon: typeof CheckCircle2; tone: string; title: string; body: string }> = {
    confirming: {
      icon: Loader2,
      tone: "bg-green-50 text-green-700",
      title: "Confirming your payment…",
      body: slow
        ? "This is taking longer than usual, but we're still checking. Keep this page open; it updates by itself. You won't be charged again."
        : "This usually takes a few seconds. Keep this page open; it updates by itself.",
    },
    success: {
      icon: CheckCircle2,
      tone: "bg-green-50 text-green-700",
      title: "Payment successful",
      body: forCertificate
        ? "Your payment has been confirmed. The verification code is on its way to the email you gave."
        : "Your payment has been confirmed. Your application will now go to the local government for review.",
    },
    unconfirmed: {
      icon: Clock3,
      tone: "bg-amber-50 text-amber-700",
      title: "Payment received, still confirming",
      body: "We haven't had the final confirmation yet. It can take a few minutes; your dashboard will update once it arrives. You won't be charged again.",
    },
    cancelled: {
      icon: XCircle,
      tone: "bg-gray-100 text-gray-600",
      title: "Payment cancelled",
      body: "You cancelled the payment, so nothing was charged. You can pay from your dashboard whenever you're ready.",
    },
    failed: {
      icon: XCircle,
      tone: "bg-red-50 text-red-700",
      title: "Payment not completed",
      body: "The payment didn't go through. If money left your account, it will be reversed by your bank; otherwise, try again from your dashboard.",
    },
  };
  const { icon: Icon, tone, title, body } = content[outcome];

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4 sm:p-10">
      <section className="w-full max-w-lg rounded-2xl bg-white p-6 text-center shadow-lg sm:p-10" aria-live="polite">
        <span className={`mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full ${tone}`}>
          <Icon className={`h-10 w-10 ${outcome === "confirming" ? "animate-spin" : ""}`} aria-hidden="true" />
        </span>
        <h1 className="mb-3 text-2xl font-bold text-gray-900">{title}</h1>
        <p className="mb-6 text-sm text-gray-600 sm:text-base">{body}</p>
        {outcome === "success" && (
          <p className="-mt-3 mb-6 flex items-center justify-center gap-2 text-sm font-medium text-green-700">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Taking you to your dashboard…
          </p>
        )}

        {(outcome === "success" || outcome === "confirming") && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-left">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-green-700" aria-hidden="true" />
            <p className="text-sm text-green-800">
              Payments are handled by Flutterwave. We never see or store your card details.
            </p>
          </div>
        )}

        {(outcome !== "confirming" || slow) && (
          <Link
            to="/dashboard"
            className="block w-full rounded-lg bg-green-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-800 sm:text-base"
          >
            Go to dashboard
          </Link>
        )}
      </section>
    </main>
  );
};

export default Successful;

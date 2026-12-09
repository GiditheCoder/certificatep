import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { useFees, useUpdateFees } from "@/api/settings";
import { getErrorMessage } from "@/lib/http";
import type { FeeRule, PaymentSettings } from "@/types/api";

// ---------------------------------------------------------------- form model

type RuleKey = keyof FeeRule;
type Provider = "flutterwave" | "partner";

interface FeeForm {
  applicationAmount: string;
  certificateAmount: string;
  platformFee: string;
  flutterwave: Record<RuleKey, string>;
  partner: Record<RuleKey, string>;
}

const EMPTY_RULE: Record<RuleKey, string> = { percent: "", flat: "", cap: "", vatPercent: "" };
const EMPTY_FORM: FeeForm = {
  applicationAmount: "",
  certificateAmount: "",
  platformFee: "",
  flutterwave: { ...EMPTY_RULE },
  partner: { ...EMPTY_RULE },
};

const text = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));
const ruleToForm = (rule: FeeRule | undefined): Record<RuleKey, string> => ({
  percent: text(rule?.percent),
  flat: text(rule?.flat),
  cap: text(rule?.cap),
  vatPercent: text(rule?.vatPercent),
});
const toForm = (settings: PaymentSettings): FeeForm => ({
  applicationAmount: text(settings.applicationAmount),
  certificateAmount: text(settings.certificateAmount),
  platformFee: text(settings.platformFee),
  flutterwave: ruleToForm(settings.flutterwave),
  partner: ruleToForm(settings.partner),
});

const amount = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine((value) => Number.isFinite(Number(value)), `${label} must be a number.`)
    .transform(Number)
    .refine((value) => value >= 0, `${label} cannot be negative.`);
const percent = (label: string) => amount(label).refine((value) => value <= 100, `${label} must be 100 or less.`);
const optionalAmount = (label: string) =>
  z.union([z.literal("").transform(() => null), amount(label)]);

const ruleSchema = (provider: string, capOptional: boolean) =>
  z.object({
    percent: percent(`${provider} percent`),
    flat: amount(`${provider} flat charge`),
    cap: capOptional ? optionalAmount(`${provider} cap`) : amount(`${provider} cap`),
    vatPercent: percent(`${provider} VAT percent`),
  });

const feeSchema = z.object({
  applicationAmount: amount("Application amount"),
  certificateAmount: amount("Certificate amount"),
  platformFee: amount("Platform fee"),
  flutterwave: ruleSchema("Flutterwave", false),
  partner: ruleSchema("Partner", true),
});

// ---------------------------------------------------------------- display

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 });

const SummaryCard = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
    <dt className="text-sm font-medium text-slate-600">{label}</dt>
    <dd className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{value}</dd>
  </div>
);

const RuleSummary = ({ title, rule }: { title: string; rule: FeeRule | undefined }) => (
  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <h2 className="border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-base font-semibold text-slate-900">{title}</h2>
    <dl className="divide-y divide-slate-100 px-5">
      {[
        ["Percent", rule ? `${rule.percent}%` : "—"],
        ["Flat charge", rule ? naira.format(rule.flat) : "—"],
        ["Cap", rule?.cap == null ? "No cap" : naira.format(rule.cap)],
        ["VAT", rule ? `${rule.vatPercent}%` : "—"],
      ].map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-4 py-3">
          <dt className="text-sm font-medium text-slate-600">{label}</dt>
          <dd className="text-sm font-semibold tabular-nums text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  </section>
);

interface NumberFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

const NumberField = ({ id, label, value, error, placeholder, onChange }: NumberFieldProps) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
      {label}
    </label>
    <input
      id={id}
      type="number"
      inputMode="decimal"
      min="0"
      step="any"
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      aria-invalid={Boolean(error) || undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:ring-2 ${
        error ? "border-red-500 focus:ring-red-100" : "border-slate-300 focus:border-emerald-600 focus:ring-emerald-100"
      }`}
    />
    {error && (
      <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
        {error}
      </p>
    )}
  </div>
);

const RULE_FIELDS: ReadonlyArray<{ key: RuleKey; label: string }> = [
  { key: "percent", label: "Percent" },
  { key: "flat", label: "Flat charge (₦)" },
  { key: "cap", label: "Cap (₦)" },
  { key: "vatPercent", label: "VAT percent" },
];

// ---------------------------------------------------------------- screen

/** Super-admin settings: application/certificate amounts and payment-provider charges. */
const Fees = () => {
  const fees = useFees();
  const updateFees = useUpdateFees();
  const [form, setForm] = useState<FeeForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Fill the form whenever fresh settings arrive.
  useEffect(() => {
    if (fees.data) setForm(toForm(fees.data));
  }, [fees.data]);

  const setTop = (field: "applicationAmount" | "certificateAmount" | "platformFee", value: string) =>
    setForm((current) => ({ ...current, [field]: value }));
  const setRule = (provider: Provider, field: RuleKey, value: string) =>
    setForm((current) => ({ ...current, [provider]: { ...current[provider], [field]: value } }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setResult(null);
    const parsed = feeSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[issue.path.join(".")] ??= issue.message;
      setErrors(next);
      setResult({ ok: false, text: "Please fix the highlighted fields." });
      return;
    }
    setErrors({});
    try {
      await updateFees.mutateAsync(parsed.data as PaymentSettings);
      setResult({ ok: true, text: "Fee settings updated successfully." });
    } catch (error) {
      setResult({ ok: false, text: getErrorMessage(error, "Unable to update fees. Please try again.") });
    }
  };

  const settings = fees.data;

  return (
    <div className="w-full">
      <header className="mb-6 border-b border-slate-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Administration</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Fees</h1>
        <p className="mt-1 text-sm text-slate-600">Review the current payment amounts and processing charges.</p>
      </header>

      {fees.isLoading ? (
        <div role="status" className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-12 text-sm text-slate-600">
          <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-700" />
          Loading fee settings...
        </div>
      ) : fees.isError || !settings ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {getErrorMessage(fees.error, "Unable to load fees. Please try again.")}
        </p>
      ) : (
        <>
          <dl className="grid gap-4 sm:grid-cols-3">
            <SummaryCard label="Application amount" value={naira.format(settings.applicationAmount)} />
            <SummaryCard label="Certificate amount" value={naira.format(settings.certificateAmount)} />
            <SummaryCard label="Platform fee" value={naira.format(settings.platformFee)} />
          </dl>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <RuleSummary title="Flutterwave (online payment)" rule={settings.flutterwave} />
            <RuleSummary title="Partner (bank transfer)" rule={settings.partner} />
          </div>

          <form onSubmit={handleSubmit} className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" noValidate>
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-slate-900">Update fees</h2>
              <p className="mt-1 text-sm text-slate-600">Adjust the payment amounts and processing rules.</p>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <fieldset className="space-y-4">
                <legend className="mb-3 text-sm font-semibold text-slate-800">Certificate amounts (₦)</legend>
                <NumberField id="fee-application" label="Application amount" value={form.applicationAmount} error={errors.applicationAmount} onChange={(value) => setTop("applicationAmount", value)} />
                <NumberField id="fee-certificate" label="Certificate amount" value={form.certificateAmount} error={errors.certificateAmount} onChange={(value) => setTop("certificateAmount", value)} />
                <NumberField id="fee-platform" label="Platform fee" value={form.platformFee} error={errors.platformFee} onChange={(value) => setTop("platformFee", value)} />
              </fieldset>

              {(["flutterwave", "partner"] as const).map((provider) => (
                <fieldset key={provider} className="space-y-4">
                  <legend className="mb-3 text-sm font-semibold text-slate-800">
                    {provider === "flutterwave" ? "Flutterwave" : "Partner"}
                  </legend>
                  {RULE_FIELDS.map(({ key, label }) => {
                    const optional = provider === "partner" && key === "cap";
                    return (
                      <NumberField
                        key={key}
                        id={`fee-${provider}-${key}`}
                        label={optional ? `${label} (optional)` : label}
                        placeholder={optional ? "No cap" : undefined}
                        value={form[provider][key]}
                        error={errors[`${provider}.${key}`]}
                        onChange={(value) => setRule(provider, key, value)}
                      />
                    );
                  })}
                </fieldset>
              ))}
            </div>

            {result && (
              <p
                role={result.ok ? "status" : "alert"}
                className={`mt-5 rounded-lg border px-4 py-3 text-sm ${
                  result.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {result.text}
              </p>
            )}

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={updateFees.isPending}
                className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {updateFees.isPending ? "Saving..." : "Save fee changes"}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
};

export default Fees;

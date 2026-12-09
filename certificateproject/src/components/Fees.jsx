import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/config/env";

const baseURL = API_BASE_URL;

const formatLabel = (key) =>
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString();
  return String(value);
};

const HIDDEN_KEYS = ["_id", "__v", "createdAt", "updatedAt"];

const EMPTY_FORM = {
  applicationAmount: "",
  certificateAmount: "",
  platformFee: "",
  flutterwave: {
    percent: "",
    flat: "",
    cap: "",
    vatPercent: "",
  },
  partner: {
    percent: "",
    flat: "",
    cap: "",
    vatPercent: "",
  },
};

const getValueAtPath = (source, path) =>
  path.reduce((value, key) => {
    if (!value || typeof value !== "object") return undefined;
    const matchingKey = Object.keys(value).find(
      (existingKey) =>
        existingKey.toLowerCase().replace(/[^a-z0-9]/g, "") ===
        key.toLowerCase().replace(/[^a-z0-9]/g, "")
    );
    return matchingKey === undefined ? undefined : value[matchingKey];
  }, source);

const readSetting = (data, paths) => {
  const sources = [data, data?.settings, data?.data, data?.data?.settings];
  for (const source of sources) {
    for (const path of paths) {
      const value = getValueAtPath(source, path);
      if (value !== undefined && value !== null) return String(value);
    }
  }
  return "";
};

const createFormValues = (data) => ({
  applicationAmount: readSetting(data, [
    ["applicationAmount"],
    ["application", "amount"],
  ]),
  certificateAmount: readSetting(data, [
    ["certificateAmount"],
    ["certificate", "amount"],
  ]),
  platformFee: readSetting(data, [
    ["platformFee"],
    ["application", "platformFee"],
    ["certificate", "platformFee"],
  ]),
  flutterwave: {
    percent: readSetting(data, [["flutterwave", "percent"]]),
    flat: readSetting(data, [["flutterwave", "flat"]]),
    cap: readSetting(data, [["flutterwave", "cap"]]),
    vatPercent: readSetting(data, [["flutterwave", "vatPercent"]]),
  },
  partner: {
    percent: readSetting(data, [["partner", "percent"]]),
    flat: readSetting(data, [["partner", "flat"]]),
    cap: readSetting(data, [["partner", "cap"]]),
    vatPercent: readSetting(data, [["partner", "vatPercent"]]),
  },
});

const SettingsTable = ({ data, depth = 0 }) => {
  const entries = Object.entries(data).filter(
    ([key]) => !HIDDEN_KEYS.includes(key)
  );

  return (
    <div
      className={
        depth === 0
          ? "grid gap-4"
          : "divide-y divide-slate-100"
      }
    >
      {entries.map(([key, value]) => {
        const isObject = value !== null && typeof value === "object";
        const isRoot = depth === 0;

        if (!isObject) {
          return (
            <div
              key={key}
              className={
                isRoot
                  ? "rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm"
                  : "flex items-center justify-between gap-4 py-3"
              }
            >
              <dt className="text-sm font-medium text-slate-600">
                {formatLabel(key)}
              </dt>
              <dd className="text-right text-sm font-semibold tabular-nums text-slate-900">
                {formatValue(value)}
              </dd>
            </div>
          );
        }

        return (
          <section
            key={key}
            className={
              isRoot
                ? "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                : "py-4 first:pt-0 last:pb-0"
            }
          >
            <h2
              className={
                isRoot
                  ? "border-b border-slate-100 bg-slate-50/70 px-5 py-4 text-base font-semibold text-slate-900"
                  : "text-sm font-semibold text-slate-800"
              }
            >
              {formatLabel(key)}
            </h2>
            {Array.isArray(value) ? (
              <div className={isRoot ? "space-y-3 p-4 sm:p-5" : "mt-3 space-y-3"}>
                {value.map((item, index) =>
                  item && typeof item === "object" ? (
                    <SettingsTable key={index} data={item} depth={depth + 1} />
                  ) : (
                    <div
                      key={index}
                      className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700"
                    >
                      {formatValue(item)}
                    </div>
                  )
                )}
              </div>
            ) : (
              <dl className={isRoot ? "px-5" : "mt-3"}>
                <SettingsTable data={value} depth={depth + 1} />
              </dl>
            )}
          </section>
        );
      })}
    </div>
  );
};

const NumberField = ({ label, value, onChange, nullable = false }) => (
  <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
    {label}
    <input
      type="number"
      min="0"
      step="any"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={nullable ? "No cap" : ""}
      required={!nullable}
      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
    />
  </label>
);

const Fees = () => {
  const [settings, setSettings] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const fetchPaymentSettings = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      setError("");
      const token = localStorage.getItem("token");
      const response = await axios.get(`${baseURL}/api/v1/settings/payment`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const paymentSettings = response.data?.data ?? response.data;
      setSettings(paymentSettings);
      const fetchedValues = createFormValues(paymentSettings);
      setFormValues((current) => ({
        applicationAmount:
          fetchedValues.applicationAmount || current.applicationAmount,
        certificateAmount:
          fetchedValues.certificateAmount || current.certificateAmount,
        platformFee: fetchedValues.platformFee || current.platformFee,
        flutterwave: {
          percent: fetchedValues.flutterwave.percent || current.flutterwave.percent,
          flat: fetchedValues.flutterwave.flat || current.flutterwave.flat,
          cap: fetchedValues.flutterwave.cap || current.flutterwave.cap,
          vatPercent:
            fetchedValues.flutterwave.vatPercent ||
            current.flutterwave.vatPercent,
        },
        partner: {
          percent: fetchedValues.partner.percent || current.partner.percent,
          flat: fetchedValues.partner.flat || current.partner.flat,
          cap: fetchedValues.partner.cap || current.partner.cap,
          vatPercent:
            fetchedValues.partner.vatPercent || current.partner.vatPercent,
        },
      }));
    } catch (err) {
      console.error(
        "Failed to load payment settings:",
        err.response?.status,
        err.response?.data || err.message
      );
      setError(err.response?.data?.message || "Unable to load fees. Please try again.");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPaymentSettings();
  }, [fetchPaymentSettings]);

  const updateFormField = (section, field, value) => {
    setFormValues((current) =>
      section
        ? {
            ...current,
            [section]: { ...current[section], [field]: value },
          }
        : { ...current, [field]: value }
    );
  };

  const handleUpdateFees = async (event) => {
    event.preventDefault();
    setSaveError("");
    setSaveSuccess("");

    const requiredValues = [
      formValues.applicationAmount,
      formValues.certificateAmount,
      formValues.platformFee,
      formValues.flutterwave.percent,
      formValues.flutterwave.flat,
      formValues.flutterwave.cap,
      formValues.flutterwave.vatPercent,
      formValues.partner.percent,
      formValues.partner.flat,
      formValues.partner.vatPercent,
    ];
    const allRequiredValuesValid = requiredValues.every(
      (value) => value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0
    );
    const partnerCapValid =
      formValues.partner.cap.trim() === "" ||
      (Number.isFinite(Number(formValues.partner.cap)) &&
        Number(formValues.partner.cap) >= 0);

    if (!allRequiredValuesValid || !partnerCapValid) {
      setSaveError("Enter valid non-negative values for all fee fields.");
      return;
    }

    const payload = {
      applicationAmount: Number(formValues.applicationAmount),
      certificateAmount: Number(formValues.certificateAmount),
      platformFee: Number(formValues.platformFee),
      flutterwave: {
        percent: Number(formValues.flutterwave.percent),
        flat: Number(formValues.flutterwave.flat),
        cap: Number(formValues.flutterwave.cap),
        vatPercent: Number(formValues.flutterwave.vatPercent),
      },
      partner: {
        percent: Number(formValues.partner.percent),
        flat: Number(formValues.partner.flat),
        cap:
          formValues.partner.cap.trim() === ""
            ? null
            : Number(formValues.partner.cap),
        vatPercent: Number(formValues.partner.vatPercent),
      },
    };

    try {
      setSaving(true);
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${baseURL}/api/v1/settings/payment`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSaveSuccess(response.data?.message || "Fee settings updated successfully.");
      await fetchPaymentSettings(false);
    } catch (err) {
      console.error(
        "Failed to update payment settings:",
        err.response?.status,
        err.response?.data || err.message
      );
      setSaveError(
        err.response?.data?.message || "Unable to update fees. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full">
      <header className="mb-6 border-b border-slate-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
          Administration
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Fees
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review the current payment amounts and processing charges.
        </p>
      </header>

      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-12 text-sm text-slate-600"
        >
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-700"
          />
          Loading fee settings...
        </div>
      ) : error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          {error}
        </p>
      ) : settings && typeof settings === "object" ? (
        <SettingsTable
          data={Object.fromEntries(
            Object.entries(settings).filter(([key]) => key !== "settings")
          )}
        />
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
          No fee settings found.
        </p>
      )}

      {!loading && !error && settings && (
        <form
          onSubmit={handleUpdateFees}
          className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Update fees
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Adjust the payment amounts and processing rules.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <fieldset className="space-y-4">
              <legend className="mb-3 text-sm font-semibold text-slate-800">
                Certificate amounts
              </legend>
              <NumberField
                label="Application amount"
                value={formValues.applicationAmount}
                onChange={(value) => updateFormField(null, "applicationAmount", value)}
              />
              <NumberField
                label="Certificate amount"
                value={formValues.certificateAmount}
                onChange={(value) => updateFormField(null, "certificateAmount", value)}
              />
              <NumberField
                label="Platform fee"
                value={formValues.platformFee}
                onChange={(value) => updateFormField(null, "platformFee", value)}
              />
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="mb-3 text-sm font-semibold text-slate-800">
                Flutterwave
              </legend>
              <NumberField
                label="Percent"
                value={formValues.flutterwave.percent}
                onChange={(value) => updateFormField("flutterwave", "percent", value)}
              />
              <NumberField
                label="Flat charge"
                value={formValues.flutterwave.flat}
                onChange={(value) => updateFormField("flutterwave", "flat", value)}
              />
              <NumberField
                label="Cap"
                value={formValues.flutterwave.cap}
                onChange={(value) => updateFormField("flutterwave", "cap", value)}
              />
              <NumberField
                label="VAT percent"
                value={formValues.flutterwave.vatPercent}
                onChange={(value) =>
                  updateFormField("flutterwave", "vatPercent", value)
                }
              />
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="mb-3 text-sm font-semibold text-slate-800">
                Partner
              </legend>
              <NumberField
                label="Percent"
                value={formValues.partner.percent}
                onChange={(value) => updateFormField("partner", "percent", value)}
              />
              <NumberField
                label="Flat charge"
                value={formValues.partner.flat}
                onChange={(value) => updateFormField("partner", "flat", value)}
              />
              <NumberField
                label="Cap (optional)"
                value={formValues.partner.cap}
                nullable
                onChange={(value) => updateFormField("partner", "cap", value)}
              />
              <NumberField
                label="VAT percent"
                value={formValues.partner.vatPercent}
                onChange={(value) => updateFormField("partner", "vatPercent", value)}
              />
            </fieldset>
          </div>

          {saveError && (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {saveError}
            </p>
          )}
          {saveSuccess && (
            <p
              role="status"
              className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {saveSuccess}
            </p>
          )}

          <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save fee changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default Fees;

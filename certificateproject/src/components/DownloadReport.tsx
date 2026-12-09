import { useState, type FormEvent } from "react";
import { Download, FileSpreadsheet, Loader2, Mail, X } from "lucide-react";
import { z } from "zod";
import { useDownloadApplicationReport } from "@/api/admin";
import { useUser } from "@/context/userContext";
import { getErrorMessage } from "@/lib/http";
import * as rules from "@/lib/validation";
import LocationSelects from "@/components/admin/LocationSelects";
import { DEFAULT_STATE } from "@/components/admin/locations";
import {
  ALERT_ERROR,
  ALERT_SUCCESS,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  CARD,
  FIELD_ERROR,
  INPUT,
  LABEL,
  MODAL_BACKDROP,
  MODAL_PANEL,
  inputClass,
} from "@/components/staff/styles";

const today = () => new Date().toISOString().slice(0, 10);

const rangeSchema = z
  .object({
    startDate: z.string().min(1, "Choose a start date."),
    endDate: z.string().min(1, "Choose an end date."),
  })
  .refine(({ startDate, endDate }) => !startDate || !endDate || startDate <= endDate, {
    message: "The start date must be on or before the end date.",
    path: ["endDate"],
  })
  .refine(({ endDate }) => !endDate || endDate <= today(), {
    message: "The end date cannot be in the future.",
    path: ["endDate"],
  });

const emailSchema = z.object({ email: rules.email });


/** Emails a report of applications for a date range, state and (optionally) LGA. */
const DownloadReport = () => {
  const { user } = useUser();
  const [location, setLocation] = useState({ state: DEFAULT_STATE, lga: "" });
  const [range, setRange] = useState({ startDate: "", endDate: "" });
  const [rangeErrors, setRangeErrors] = useState<Record<string, string>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [sent, setSent] = useState(false);
  const report = useDownloadApplicationReport();

  const openModal = () => {
    const errors = rules.fieldErrors(rangeSchema, range) as Record<string, string>;
    setRangeErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setEmail((current) => current || user?.email || "");
    setEmailError("");
    setSent(false);
    report.reset();
    setModalOpen(true);
  };

  const closeModal = () => {
    if (report.isPending) return;
    setModalOpen(false);
  };

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    const error = rules.fieldErrors(emailSchema, { email }).email;
    setEmailError(error ?? "");
    if (error) return;
    try {
      await report.mutateAsync({
        email: email.trim(),
        startDate: range.startDate,
        endDate: range.endDate,
        state: location.state,
        ...(location.lga ? { lga: location.lga } : {}),
      });
      setSent(true);
    } catch {
      // Shown from report.error below.
    }
  };

  return (
    <div className="max-w-3xl">
      <section className={CARD}>
        <header className="flex items-center gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600 ring-1 ring-inset ring-green-600/10">
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-gray-900">Applications report</h2>
            <p className="text-sm text-gray-500">The report is emailed to you as a spreadsheet.</p>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 md:grid-cols-2">
          <LocationSelects
            state={location.state}
            lga={location.lga}
            onChange={setLocation}
            selectClassName={INPUT}
            labelClassName={`${LABEL} mb-0 flex flex-col gap-1.5`}
          />
          {(["startDate", "endDate"] as const).map((field) => (
            <div key={field}>
              <label htmlFor={field} className={LABEL}>
                {field === "startDate" ? "Start date" : "End date"}
              </label>
              <input
                id={field}
                type="date"
                max={today()}
                value={range[field]}
                onChange={(event) => {
                  setRange((current) => ({ ...current, [field]: event.target.value }));
                  setRangeErrors({});
                }}
                aria-invalid={Boolean(rangeErrors[field]) || undefined}
                className={inputClass(Boolean(rangeErrors[field]))}
              />
              {rangeErrors[field] && <p className={FIELD_ERROR}>{rangeErrors[field]}</p>}
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-gray-100 px-5 py-4 sm:px-6">
          <button type="button" onClick={openModal} className={BUTTON_PRIMARY}>
            <Download size={16} aria-hidden="true" />
            Get report
          </button>
        </div>
      </section>

      {modalOpen && (
        <div className={MODAL_BACKDROP} onClick={closeModal}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-dialog-title"
            className={`${MODAL_PANEL} relative`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X size={20} />
            </button>

            <div className="mb-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-600 ring-1 ring-inset ring-green-600/10">
                <Mail size={20} aria-hidden="true" />
              </div>
              <h2 id="report-dialog-title" className="text-lg font-semibold text-gray-900">
                Email the report
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {range.startDate} to {range.endDate} · {location.lga || `all LGAs in ${location.state}`}
              </p>
            </div>

            {sent ? (
              <div role="status" className="space-y-4">
                <p className={ALERT_SUCCESS}>
                  Report request sent. Check {email.trim()} in a few minutes.
                </p>
                <button
                  type="button"
                  onClick={closeModal}
                  className={`${BUTTON_SECONDARY} w-full`}
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSend} noValidate>
                <label htmlFor="report-email" className={LABEL}>
                  Email Address
                </label>
                <input
                  id="report-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError("");
                  }}
                  placeholder="your.email@example.com"
                  disabled={report.isPending}
                  aria-invalid={Boolean(emailError) || undefined}
                  className={inputClass(Boolean(emailError))}
                />
                {emailError && <p className={FIELD_ERROR}>{emailError}</p>}
                {report.isError && (
                  <p role="alert" className={`${ALERT_ERROR} mt-4`}>
                    {getErrorMessage(report.error, "Could not request the report. Please try again.")}
                  </p>
                )}
                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={report.isPending}
                    className={`${BUTTON_SECONDARY} flex-1`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={report.isPending}
                    className={`${BUTTON_PRIMARY} flex-1`}
                  >
                    {report.isPending && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
                    {report.isPending ? "Sending..." : "Send report"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DownloadReport;

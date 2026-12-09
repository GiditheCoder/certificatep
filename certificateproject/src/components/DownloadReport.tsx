import { useState, type FormEvent } from "react";
import { Download, Loader2, Mail, X } from "lucide-react";
import { z } from "zod";
import { useDownloadApplicationReport } from "@/api/admin";
import { useUser } from "@/context/userContext";
import { getErrorMessage } from "@/lib/http";
import * as rules from "@/lib/validation";
import LocationSelects from "@/components/admin/LocationSelects";
import { DEFAULT_STATE } from "@/components/admin/locations";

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

const INPUT = "w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20";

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
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8 mt-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-gray-800 mb-2">Download Report</h1>
          <p className="mb-8 text-sm text-gray-600">The report is emailed to you as a spreadsheet.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <LocationSelects
              state={location.state}
              lga={location.lga}
              onChange={setLocation}
              selectClassName={INPUT}
              labelClassName="flex flex-col gap-2 text-sm font-medium text-gray-700"
            />
            {(["startDate", "endDate"] as const).map((field) => (
              <div key={field}>
                <label htmlFor={field} className="block text-sm font-medium text-gray-700 mb-2">
                  {field === "startDate" ? "Start Date" : "End Date"}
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
                  className={`${INPUT} ${rangeErrors[field] ? "border-red-500" : ""}`}
                />
                {rangeErrors[field] && <p className="mt-1 text-xs text-red-600">{rangeErrors[field]}</p>}
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={openModal}
              className="flex items-center gap-2 rounded-lg bg-green-700 px-6 py-2.5 font-medium text-white hover:bg-green-800"
            >
              <Download size={18} aria-hidden="true" />
              Download
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={closeModal}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-dialog-title"
            className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close"
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>

            <div className="mb-6">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Mail className="text-green-700" size={24} aria-hidden="true" />
              </div>
              <h2 id="report-dialog-title" className="text-xl font-semibold text-gray-800 mb-2">
                Email the report
              </h2>
              <p className="text-gray-600 text-sm">
                {range.startDate} to {range.endDate} · {location.lga || `all LGAs in ${location.state}`}
              </p>
            </div>

            {sent ? (
              <div role="status" className="space-y-4">
                <p className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                  Report request sent. Check {email.trim()} in a few minutes.
                </p>
                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSend} noValidate>
                <label htmlFor="report-email" className="block text-sm font-medium text-gray-700 mb-2">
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
                  className={`${INPUT} ${emailError ? "border-red-500" : ""}`}
                />
                {emailError && <p className="mt-1 text-xs text-red-600">{emailError}</p>}
                {report.isError && (
                  <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {getErrorMessage(report.error, "Could not request the report. Please try again.")}
                  </p>
                )}
                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={report.isPending}
                    className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={report.isPending}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 font-medium text-white hover:bg-green-800 disabled:opacity-50"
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

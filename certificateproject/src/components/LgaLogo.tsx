import { useRef, useState, type ChangeEvent } from "react";
import { useDeleteLgaLogo, useLgaLogoUrl, useUploadLgaLogo } from "@/api/settings";
import { useLgas } from "@/api/locations";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { getErrorMessage } from "@/lib/http";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const DEFAULT_LGA = /obafemi[\s-]*owode/i;
const BUTTON =
  "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

type Message = { ok: boolean; text: string } | null;

/** Super-admin settings: view, upload, replace or delete the logo shown for an LGA. */
const LgaLogo = ({ lga: initialLga = "" }: { lga?: string }) => {
  const lgas = useLgas("Ogun");
  const [chosenLga, setChosenLga] = useState(initialLga);
  // Until someone picks one, default to Obafemi Owode (or the first LGA).
  const lga = chosenLga || lgas.data?.find((name) => DEFAULT_LGA.test(name)) || lgas.data?.[0] || "";

  const logo = useLgaLogoUrl(lga || undefined);
  const upload = useUploadLgaLogo();
  const remove = useDeleteLgaLogo();
  const [file, setFile] = useState<File | null>(null);
  const [displayFailed, setDisplayFailed] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const preview = useObjectUrl(file);

  const hasLogo = Boolean(logo.data);
  const busy = upload.isPending || remove.isPending;

  const clearSelection = () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const handleLgaChange = (event: ChangeEvent<HTMLSelectElement>) => {
    setChosenLga(event.target.value);
    setDisplayFailed(false);
    clearSelection();
    setMessage(null);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    setMessage(null);
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      setMessage({ ok: false, text: "Please choose an image file (PNG, JPG, SVG…)." });
      clearSelection();
      return;
    }
    if (selected.size > MAX_LOGO_BYTES) {
      setMessage({ ok: false, text: "The logo must be 2 MB or smaller." });
      clearSelection();
      return;
    }
    setFile(selected);
  };

  const handleSave = async () => {
    if (!file) return;
    setMessage(null);
    try {
      await upload.mutateAsync({ lga, file, replace: hasLogo });
      setMessage({ ok: true, text: hasLogo ? "Logo updated successfully." : "Logo uploaded successfully." });
      setDisplayFailed(false);
      clearSelection();
    } catch (error) {
      setMessage({ ok: false, text: getErrorMessage(error, hasLogo ? "Failed to update logo." : "Failed to upload logo.") });
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete the logo for ${lga} Local Government? This cannot be undone.`)) return;
    setMessage(null);
    try {
      await remove.mutateAsync(lga);
      setMessage({ ok: true, text: "Logo deleted." });
    } catch (error) {
      setMessage({ ok: false, text: getErrorMessage(error, "Failed to delete logo.") });
    }
  };

  return (
    <div className="w-full">
      <header className="mb-6 border-b border-slate-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Administration</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">LGA Logo</h1>
        <p className="mt-1 text-sm text-slate-600">
          {lga ? `Logo for ${lga} Local Government Area.` : "Select an LGA to manage its logo."}
        </p>
      </header>

      <div className="mb-6 max-w-sm">
        <label htmlFor="lga-logo-select" className="mb-1 block text-sm font-semibold text-slate-700">
          Local Government Area
        </label>
        <select
          id="lga-logo-select"
          value={lga}
          onChange={handleLgaChange}
          disabled={busy || lgas.isLoading}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        >
          {!lga && <option value="">{lgas.isLoading ? "Loading LGAs..." : "Select an LGA"}</option>}
          {lga && !lgas.data?.includes(lga) && <option value={lga}>{lga}</option>}
          {(lgas.data ?? []).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {lgas.isError && <p className="mt-1 text-xs text-red-600">Unable to load the list of LGAs.</p>}
      </div>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`mb-5 rounded-xl border px-5 py-3 text-sm ${
            message.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="current-logo-title">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="current-logo-title" className="text-base font-semibold text-slate-900">
              Current logo
            </h2>
            {hasLogo && !logo.isLoading && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                className={`${BUTTON} border border-red-200 bg-white text-red-700 hover:bg-red-50`}
              >
                {remove.isPending ? "Deleting…" : "Delete logo"}
              </button>
            )}
          </div>

          {logo.isLoading ? (
            <div role="status" className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-600">
              <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-700" />
              Loading LGA logo...
            </div>
          ) : logo.isError || displayFailed ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {displayFailed ? "The LGA logo could not be displayed." : "Unable to load the LGA logo. Please try again."}
            </p>
          ) : logo.data ? (
            <div className="flex min-h-64 items-center justify-center rounded-lg bg-slate-50 p-6">
              <img
                src={logo.data}
                alt={`${lga} Local Government logo`}
                className="max-h-64 max-w-full object-contain"
                onError={() => setDisplayFailed(true)}
              />
            </div>
          ) : (
            <div className="flex min-h-64 items-center justify-center rounded-lg border-2 border-dashed border-slate-200 text-sm text-slate-500">
              No logo uploaded for this LGA yet.
            </div>
          )}
        </section>

        {lga && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="upload-logo-title">
            <h2 id="upload-logo-title" className="mb-4 text-base font-semibold text-slate-900">
              {hasLogo ? "Replace logo" : "Upload logo"}
            </h2>
            <label
              htmlFor="lga-logo-file"
              className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600 hover:border-emerald-500 hover:bg-emerald-50/40"
            >
              {preview ? (
                <img src={preview} alt="Selected logo preview" className="max-h-40 max-w-full object-contain" />
              ) : (
                <>
                  <span className="font-semibold text-slate-800">Click to choose an image</span>
                  <span className="text-xs text-slate-500">PNG, JPG or SVG, up to 2 MB</span>
                </>
              )}
              {file && <span className="mt-2 text-xs text-slate-500">{file.name}</span>}
            </label>
            <input
              id="lga-logo-file"
              ref={fileInput}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSave}
                disabled={!file || busy || logo.isLoading}
                className={`${BUTTON} bg-emerald-700 text-white hover:bg-emerald-800`}
              >
                {upload.isPending ? (hasLogo ? "Updating…" : "Uploading…") : hasLogo ? "Update logo" : "Upload logo"}
              </button>
              {file && (
                <button
                  type="button"
                  onClick={clearSelection}
                  disabled={busy}
                  className={`${BUTTON} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
                >
                  Cancel
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default LgaLogo;

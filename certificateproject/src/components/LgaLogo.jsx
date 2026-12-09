import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/config/env";

const baseURL = API_BASE_URL;
// Name of the multipart field the backend expects the image file under.
const LOGO_FIELD = "logo";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const extractMessage = (err, fallback) =>
  err?.response?.data?.message || err?.response?.data?.error || fallback;

const LgaLogo = ({ lga: defaultLga = "", requestId }) => {
  const [lgas, setLgas] = useState([]);
  const [lga, setLga] = useState(defaultLga);
  const [lgaListError, setLgaListError] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(""); // "upload" | "update" | "delete" | ""
  const [message, setMessage] = useState({ type: "", text: "" });
  const fileInputRef = useRef(null);

  const endpoint = `${baseURL}/api/v1/lga-logo/${encodeURIComponent(lga)}`;
  const hasLogo = Boolean(logoUrl);

  // ===== Load the list of Ogun LGAs for the selector =====
  useEffect(() => {
    let active = true;
    const fetchLgas = async () => {
      try {
        const response = await axios.get(`${baseURL}/api/v1/lgas?state=Ogun`);
        const list = response.data?.data?.lgas;
        if (!Array.isArray(list)) throw new Error("Unexpected LGA response format.");
        if (!active) return;
        setLgas(list);
        setLga((current) => {
          if (current) return current;
          const owode = list.find((name) => /obafemi[\s-]*owode/i.test(name));
          return owode || list[0] || "";
        });
      } catch (err) {
        if (active) setLgaListError(extractMessage(err, "Unable to load the list of LGAs."));
      }
    };
    fetchLgas();
    return () => {
      active = false;
    };
  }, []);

  // ===== GET: load the current logo =====
  useEffect(() => {
    let active = true;
    let objectUrl = "";

    const fetchLgaLogo = async () => {
      if (!lga) {
        setLogoUrl("");
        setError("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        setLogoUrl("");
        const response = await axios.get(endpoint, {
          headers: authHeaders(),
          responseType: "blob",
        });
        const contentType = (
          response.headers["content-type"] ||
          response.data.type ||
          ""
        ).toLowerCase();

        let nextLogoUrl;
        if (contentType.startsWith("image/")) {
          objectUrl = URL.createObjectURL(response.data);
          nextLogoUrl = objectUrl;
        } else {
          const payload = JSON.parse(await response.data.text());
          const logo =
            payload?.data?.logoUrl ??
            payload?.data?.logo ??
            payload?.logoUrl ??
            payload?.logo ??
            payload?.url;

          if (typeof logo !== "string" || !logo.trim()) {
            nextLogoUrl = ""; // no logo stored yet
          } else {
            nextLogoUrl = /^(https?:|data:|blob:)/i.test(logo)
              ? logo
              : new URL(logo, `${baseURL}/`).toString();
          }
        }

        if (active) {
          setLogoUrl(nextLogoUrl);
        } else if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
      } catch (fetchError) {
        if (!active) return;
        if (fetchError.response?.status === 404) {
          // No logo uploaded for this LGA yet — not an error.
          setLogoUrl("");
        } else {
          console.error("Failed to load LGA logo:", fetchError.message);
          setError("Unable to load the LGA logo. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchLgaLogo();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [lga, requestId, refreshKey, endpoint]);

  // Keep the local preview URL tidy.
  useEffect(() => {
    if (!file) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const clearSelection = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    setMessage({ type: "", text: "" });
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      setMessage({ type: "error", text: "Please choose an image file (PNG, JPG, SVG…)." });
      clearSelection();
      return;
    }
    setFile(selected);
  };

  // ===== PUT (new upload) / PATCH (replace existing) =====
  const sendLogo = async (method) => {
    if (!file) {
      setMessage({ type: "error", text: "Choose a logo image first." });
      return;
    }
    const formData = new FormData();
    formData.append(LOGO_FIELD, file);

    try {
      setBusy(method === "put" ? "upload" : "update");
      setMessage({ type: "", text: "" });
      await axios({
        method,
        url: endpoint,
        data: formData,
        headers: { ...authHeaders(), "Content-Type": "multipart/form-data" },
      });
      setMessage({
        type: "success",
        text: method === "put" ? "Logo uploaded successfully." : "Logo updated successfully.",
      });
      clearSelection();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      console.error("LGA logo save failed:", err.response?.data || err.message);
      setMessage({
        type: "error",
        text: extractMessage(
          err,
          method === "put" ? "Failed to upload logo." : "Failed to update logo."
        ),
      });
    } finally {
      setBusy("");
    }
  };

  // ===== DELETE =====
  const handleDelete = async () => {
    if (!window.confirm(`Delete the logo for ${lga} Local Government?`)) return;
    try {
      setBusy("delete");
      setMessage({ type: "", text: "" });
      await axios.delete(endpoint, { headers: authHeaders() });
      setMessage({ type: "success", text: "Logo deleted." });
      setRefreshKey((k) => k + 1);
    } catch (err) {
      console.error("LGA logo delete failed:", err.response?.data || err.message);
      setMessage({ type: "error", text: extractMessage(err, "Failed to delete logo.") });
    } finally {
      setBusy("");
    }
  };

  const btnBase =
    "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="w-full">
      <header className="mb-6 border-b border-slate-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
          Administration
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          LGA Logo
        </h1>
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
          onChange={(e) => {
            setLga(e.target.value);
            clearSelection();
            setMessage({ type: "", text: "" });
          }}
          disabled={Boolean(busy)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        >
          {!lga && <option value="">Select an LGA</option>}
          {lga && !lgas.includes(lga) && <option value={lga}>{lga}</option>}
          {lgas.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {lgaListError && <p className="mt-1 text-xs text-red-600">{lgaListError}</p>}
      </div>

      {message.text && (
        <p
          role={message.type === "error" ? "alert" : "status"}
          className={`mb-5 rounded-xl border px-5 py-3 text-sm ${
            message.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ===== Current logo (GET) ===== */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">Current logo</h2>
            {hasLogo && !loading && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={Boolean(busy)}
                className={`${btnBase} border border-red-200 bg-white text-red-700 hover:bg-red-50`}
              >
                {busy === "delete" ? "Deleting…" : "Delete logo"}
              </button>
            )}
          </div>

          {loading ? (
            <div
              role="status"
              className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-600"
            >
              <span
                aria-hidden="true"
                className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-700"
              />
              Loading LGA logo...
            </div>
          ) : error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </p>
          ) : hasLogo ? (
            <div className="flex min-h-64 items-center justify-center rounded-lg bg-slate-50 p-6">
              <img
                src={logoUrl}
                alt={`${lga} Local Government logo`}
                className="max-h-64 max-w-full object-contain"
                onError={() => setError("The LGA logo could not be displayed.")}
              />
            </div>
          ) : (
            <div className="flex min-h-64 items-center justify-center rounded-lg border-2 border-dashed border-slate-200 text-sm text-slate-500">
              No logo uploaded for this LGA yet.
            </div>
          )}
        </section>

        {/* ===== Upload / Update (PUT / PATCH) ===== */}
        {lga && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              {hasLogo ? "Replace logo" : "Upload logo"}
            </h2>

            <label
              htmlFor="lga-logo-file"
              className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600 hover:border-emerald-500 hover:bg-emerald-50/40"
            >
              {preview ? (
                <img
                  src={preview}
                  alt="Selected logo preview"
                  className="max-h-40 max-w-full object-contain"
                />
              ) : (
                <>
                  <span className="font-semibold text-slate-800">Click to choose an image</span>
                  <span className="text-xs text-slate-500">PNG, JPG or SVG</span>
                </>
              )}
              {file && <span className="mt-2 text-xs text-slate-500">{file.name}</span>}
            </label>
            <input
              id="lga-logo-file"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />

            <div className="mt-4 flex flex-wrap gap-3">
              {hasLogo ? (
                <button
                  type="button"
                  onClick={() => sendLogo("patch")}
                  disabled={!file || Boolean(busy) || loading}
                  className={`${btnBase} bg-emerald-700 text-white hover:bg-emerald-800`}
                >
                  {busy === "update" ? "Updating…" : "Update logo"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => sendLogo("put")}
                  disabled={!file || Boolean(busy) || loading}
                  className={`${btnBase} bg-emerald-700 text-white hover:bg-emerald-800`}
                >
                  {busy === "upload" ? "Uploading…" : "Upload logo"}
                </button>
              )}
              {file && (
                <button
                  type="button"
                  onClick={clearSelection}
                  disabled={Boolean(busy)}
                  className={`${btnBase} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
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

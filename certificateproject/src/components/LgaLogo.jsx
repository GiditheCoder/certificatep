import React, { useEffect, useState } from "react";
import axios from "axios";

const baseURL = "https://certapp-aae046f75d3f.herokuapp.com";

const LgaLogo = ({ lga, requestId }) => {
  const [logoUrl, setLogoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let objectUrl = "";

    const fetchLgaLogo = async () => {
      if (!lga) {
        setLogoUrl("");
        setError("No LGA is assigned to this account.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        setLogoUrl("");
        const response = await axios.get(
          `${baseURL}/api/v1/lga-logo/${encodeURIComponent(lga)}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
            responseType: "blob",
          }
        );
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
            throw new Error("The LGA logo response did not include a logo URL.");
          }

          nextLogoUrl = /^(https?:|data:|blob:)/i.test(logo)
            ? logo
            : new URL(logo, `${baseURL}/`).toString();
        }

        if (active) {
          setLogoUrl(nextLogoUrl);
        } else if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
      } catch (fetchError) {
        console.error(
          "Failed to load LGA logo:",
          fetchError.response?.data || fetchError.message
        );
        if (active) setError("Unable to load the LGA logo. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchLgaLogo();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [lga, requestId]);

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
          {lga ? `Logo for ${lga} Local Government Area.` : "LGA logo details"}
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
          Loading LGA logo...
        </div>
      ) : error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          {error}
        </p>
      ) : (
        <div className="flex min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <img
            src={logoUrl}
            alt={`${lga} Local Government logo`}
            className="max-h-80 max-w-full object-contain"
            onError={() => setError("The LGA logo could not be displayed.")}
          />
        </div>
      )}
    </div>
  );
};

export default LgaLogo;

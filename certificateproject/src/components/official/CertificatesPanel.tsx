import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { useAdminCertificates, useRevokeCertificate } from "@/api/certificates";
import { getErrorMessage } from "@/lib/http";
import type { Certificate } from "@/types/api";

const MIN_REASON = 10;

/** Ogun indigenes are listed under their LGA of origin; others under where they live. */
const certificateLga = (certificate: Certificate) => {
  const app = certificate.application;
  if (!app) return null;
  return app.stateOfOrigin?.trim().toLowerCase() === "ogun" ? app.lga : app.lgaOfResident || app.lga;
};

const RevokeDialog = ({ certificate, onClose }: { certificate: Certificate; onClose: () => void }) => {
  const revoke = useRevokeCertificate();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const name = certificate.application?.fullNames || "this applicant";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < MIN_REASON) {
      setError(`Give a reason of at least ${MIN_REASON} characters.`);
      return;
    }
    setError("");
    try {
      await revoke.mutateAsync({ id: certificate._id, revocationReason: trimmed });
      onClose();
    } catch (failure) {
      setError(getErrorMessage(failure, "Unable to revoke the certificate. Please try again."));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="revoke-title"
        className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
        noValidate
      >
        <h2 id="revoke-title" className="text-xl font-bold text-gray-900">
          Revoke certificate
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Revoke the certificate for <strong>{name}</strong> ({certificate.certificateRef}). Anyone who checks it will see it
          is no longer valid. This cannot be undone here.
        </p>
        <label htmlFor="revocation-reason" className="mt-5 block text-sm font-semibold text-gray-700">
          Revocation reason
        </label>
        <textarea
          id="revocation-reason"
          rows={4}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Explain why this certificate is being revoked"
          disabled={revoke.isPending}
          aria-invalid={Boolean(error) || undefined}
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
        />
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={revoke.isPending}
            className="rounded-md border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={revoke.isPending}
            className="flex items-center gap-2 rounded-md bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {revoke.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {revoke.isPending ? "Revoking..." : "Revoke certificate"}
          </button>
        </div>
      </form>
    </div>
  );
};

/** Certificates issued for the official's LGA; any that are still valid can be revoked. */
const CertificatesPanel = () => {
  const certificates = useAdminCertificates();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Certificate | null>(null);

  const term = search.trim().toLowerCase();
  const list = certificates.data ?? [];
  const rows = list.filter(
    (certificate) =>
      !term ||
      (certificate.application?.fullNames ?? "").toLowerCase().includes(term) ||
      certificate.certificateRef?.toLowerCase().includes(term)
  );

  return (
    <section aria-labelledby="certificates-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="certificates-title" className="text-xl font-bold">
          Issued Certificates
        </h2>
        <input
          type="search"
          aria-label="Search certificates by name or reference"
          placeholder="Search by name or reference"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-w-[200px] flex-1 sm:max-w-sm rounded-md border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
        />
      </div>

      {certificates.isLoading ? (
        <p role="status" className="py-10 text-center text-gray-600 animate-pulse">
          Loading certificates...
        </p>
      ) : certificates.isError ? (
        <p role="alert" className="py-10 text-center text-red-600">
          {getErrorMessage(certificates.error, "Unable to load certificates.")}
        </p>
      ) : rows.length === 0 ? (
        <p className="py-10 text-center font-medium text-gray-400">
          {list.length ? "No matching certificates." : "No certificates found."}
        </p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-md border border-gray-200 bg-white shadow-sm">
          {rows.map((certificate) => {
            const app = certificate.application;
            return (
              <li key={certificate._id} className="flex items-center justify-between gap-4 p-4">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{app?.fullNames || "Unknown"}</span>
                  <span className="mt-1 block truncate text-sm text-gray-500">
                    {certificateLga(certificate) || "LGA unavailable"}
                    {app?.stateOfOrigin && <> · {app.stateOfOrigin}</>}
                    {" · "}
                    {certificate.certificateRef}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs text-gray-500">
                  <span className="mb-1 block">{new Date(certificate.updatedAt || certificate.createdAt).toLocaleDateString()}</span>
                  {certificate.isRevoked ? (
                    <span className="font-semibold text-red-600" title={certificate.revocationReason}>
                      Revoked
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelected(certificate)}
                      className="font-semibold text-red-600 hover:underline"
                    >
                      Revoke
                    </button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {selected && <RevokeDialog certificate={selected} onClose={() => setSelected(null)} />}
    </section>
  );
};

export default CertificatesPanel;

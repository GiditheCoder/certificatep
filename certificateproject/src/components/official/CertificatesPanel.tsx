import { useState, type FormEvent } from "react";
import { Award, BadgeCheck, Ban, Loader2, Search, ShieldAlert } from "lucide-react";
import { useAdminCertificates, useRevokeCertificate } from "@/api/certificates";
import { getErrorMessage } from "@/lib/http";
import type { Certificate } from "@/types/api";
import {
  ALERT_ERROR,
  BUTTON_DANGER,
  BUTTON_DANGER_OUTLINE,
  BUTTON_SECONDARY,
  CARD,
  FIELD_ERROR,
  INPUT,
  LABEL,
  MODAL_BACKDROP,
  MODAL_PANEL,
  inputClass,
} from "@/components/staff/styles";
import { EmptyState, LoadingState, StatCard } from "@/components/staff/ui";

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
    <div className={MODAL_BACKDROP}>
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="revoke-title"
        className={MODAL_PANEL}
        noValidate
      >
        <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 id="revoke-title" className="text-lg font-semibold text-gray-900">
          Revoke certificate
        </h2>
        <p className="mt-1.5 text-sm text-gray-500">
          Revoke the certificate for <strong className="font-semibold text-gray-800">{name}</strong> (
          {certificate.certificateRef}). Anyone who checks it will see it is no longer valid. This cannot be undone here.
        </p>
        <label htmlFor="revocation-reason" className={`${LABEL} mt-5`}>
          Reason
        </label>
        <textarea
          id="revocation-reason"
          rows={4}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Explain why this certificate is being revoked"
          disabled={revoke.isPending}
          aria-invalid={Boolean(error) || undefined}
          className={inputClass(Boolean(error))}
        />
        {error && (
          <p role="alert" className={FIELD_ERROR}>
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={revoke.isPending} className={BUTTON_SECONDARY}>
            Cancel
          </button>
          <button type="submit" disabled={revoke.isPending} className={BUTTON_DANGER}>
            {revoke.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {revoke.isPending ? "Revoking…" : "Revoke certificate"}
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
  const revokedCount = list.filter((certificate) => certificate.isRevoked).length;
  const rows = list.filter(
    (certificate) =>
      !term ||
      (certificate.application?.fullNames ?? "").toLowerCase().includes(term) ||
      certificate.certificateRef?.toLowerCase().includes(term)
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Issued" value={list.length} icon={Award} tone="blue" loading={certificates.isLoading} />
        <StatCard label="Valid" value={list.length - revokedCount} icon={BadgeCheck} tone="green" loading={certificates.isLoading} />
        <StatCard label="Revoked" value={revokedCount} icon={Ban} tone="red" loading={certificates.isLoading} />
      </div>

      <section className={CARD} aria-labelledby="certificates-title">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 id="certificates-title" className="text-base font-semibold text-gray-900">
              Issued certificates
            </h2>
            <p className="mt-0.5 text-sm text-gray-500">Search by applicant name or certificate reference.</p>
          </div>
          <div className="relative sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search certificates by name or reference"
              placeholder="Name or reference"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`${INPUT} pl-10`}
            />
          </div>
        </div>

        {certificates.isLoading ? (
          <LoadingState label="Loading certificates…" />
        ) : certificates.isError ? (
          <div className="p-5">
            <p role="alert" className={ALERT_ERROR}>
              {getErrorMessage(certificates.error, "Unable to load certificates.")}
            </p>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Award}
            title={list.length ? "No matching certificates" : "No certificates yet"}
            description={list.length ? "Try another name or reference." : "Approved applications will appear here."}
          />
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((certificate) => {
              const app = certificate.application;
              return (
                <li key={certificate._id} className="flex items-center gap-4 px-4 py-3.5 sm:px-5">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
                      certificate.isRevoked ? "bg-red-50 text-red-500 ring-red-600/10" : "bg-green-50 text-green-600 ring-green-600/10"
                    }`}
                  >
                    {certificate.isRevoked ? <Ban className="h-5 w-5" aria-hidden="true" /> : <Award className="h-5 w-5" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold capitalize text-gray-900">
                      {app?.fullNames || "Unknown applicant"}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-gray-500">
                      <span className="font-mono">{certificate.certificateRef}</span>
                      {" · "}
                      {certificateLga(certificate) || "LGA unavailable"}
                      {app?.stateOfOrigin && <>, {app.stateOfOrigin}</>}
                      {" · "}
                      {new Date(certificate.updatedAt || certificate.createdAt).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </span>
                  {certificate.isRevoked ? (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/15"
                      title={certificate.revocationReason}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                      Revoked
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelected(certificate)}
                      className={`${BUTTON_DANGER_OUTLINE} px-3 py-1.5 text-xs`}
                    >
                      Revoke
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {selected && <RevokeDialog certificate={selected} onClose={() => setSelected(null)} />}
    </div>
  );
};

export default CertificatesPanel;

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { z } from "zod";
import { ImagePlus, Loader2, PenLine, Trash2, UserRound, X } from "lucide-react";
import { useDeleteSignatory, useRegisterSignatory, useSignatory, useUpdateSignatory } from "@/api/signatory";
import { useUser } from "@/context/userContext";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { getErrorMessage } from "@/lib/http";
import * as rules from "@/lib/validation";
import StaffLayout from "@/components/staff/StaffLayout";
import {
  ALERT_ERROR,
  ALERT_WARNING,
  BUTTON_DANGER,
  BUTTON_DANGER_OUTLINE,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  CARD,
  FIELD_ERROR,
  LABEL,
  MODAL_BACKDROP,
  MODAL_PANEL,
  inputClass,
} from "@/components/staff/styles";
import { LoadingState } from "@/components/staff/ui";

type SignatureField = "chairmanSignature" | "secretarySignature";
const MAX_SIGNATURE_BYTES = 2 * 1024 * 1024;

const nameSchema = z.object({
  chairmanName: rules.fullName("Chairman's name"),
  secretaryName: rules.fullName("Secretary's name"),
});

const SIGNERS: ReadonlyArray<{ name: "chairmanName" | "secretaryName"; file: SignatureField; title: string }> = [
  { name: "chairmanName", file: "chairmanSignature", title: "Chairman" },
  { name: "secretaryName", file: "secretarySignature", title: "Secretary" },
];

interface SignatureInputProps {
  id: string;
  label: string;
  file: File | null;
  savedUrl: string | undefined;
  error?: string;
  onChange: (file: File | null) => void;
}

/** Picks a signature image, showing the new file or the one already saved. */
const SignatureInput = ({ id, label, file, savedUrl, error, onChange }: SignatureInputProps) => {
  const input = useRef<HTMLInputElement>(null);
  const preview = useObjectUrl(file) ?? savedUrl;

  const clear = () => {
    onChange(null);
    if (input.current) input.current.value = "";
  };

  return (
    <div>
      <span className={LABEL}>{label}</span>
      <div
        className={`relative flex h-36 items-center justify-center rounded-xl border-2 border-dashed transition ${
          error ? "border-red-300 bg-red-50/40" : "border-gray-200 bg-gray-50/60 hover:border-green-400 hover:bg-green-50/40"
        }`}
      >
        {preview ? (
          <img src={preview} alt={`${label} preview`} className="max-h-28 max-w-[85%] object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-1.5 text-center text-sm text-gray-500">
            <ImagePlus className="h-6 w-6 text-gray-400" aria-hidden="true" />
            <span className="font-medium text-gray-700">Click to upload</span>
            <span className="text-xs">PNG or JPG, up to 2 MB</span>
          </span>
        )}
        <label htmlFor={id} className="absolute inset-0 cursor-pointer rounded-xl">
          <span className="sr-only">Choose {label.toLowerCase()}</span>
        </label>
        <input
          id={id}
          ref={input}
          type="file"
          accept="image/*"
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.files?.[0] ?? null)}
          aria-invalid={Boolean(error) || undefined}
          className="sr-only"
        />
        {file && (
          <button
            type="button"
            onClick={clear}
            aria-label={`Remove new ${label.toLowerCase()}`}
            className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-500 shadow ring-1 ring-gray-200 hover:text-red-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {error ? (
        <p className={FIELD_ERROR}>{error}</p>
      ) : (
        preview &&
        !file && <p className="mt-1.5 text-xs text-gray-500">Saved signature. Click the box to replace it.</p>
      )}
    </div>
  );
};

/**
 * Chairman and secretary names and signatures for an LGA, printed on its
 * certificates. Creates the record if there is none, otherwise edits it.
 */
const Signatures = () => {
  const { user } = useUser();
  const routeLga = (useLocation().state as { lga?: string } | null)?.lga;
  // Fall back to the official's own LGA so the page survives a refresh.
  const lga = routeLga ?? (user && "lga" in user ? String(user.lga ?? "") : "");

  const signatory = useSignatory(lga || undefined);
  const existing = signatory.data ?? null;

  const register = useRegisterSignatory();
  const update = useUpdateSignatory();
  const remove = useDeleteSignatory();
  const busy = register.isPending || update.isPending || remove.isPending;

  const [names, setNames] = useState({ chairmanName: "", secretaryName: "" });
  const [files, setFiles] = useState<Record<SignatureField, File | null>>({ chairmanSignature: null, secretarySignature: null });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setNames({ chairmanName: existing?.chairmanName ?? "", secretaryName: existing?.secretaryName ?? "" });
  }, [existing?.chairmanName, existing?.secretaryName]);

  const setFile = (field: SignatureField, file: File | null) => {
    setErrors((previous) => ({ ...previous, [field]: "" }));
    if (file && !file.type.startsWith("image/")) {
      setErrors((previous) => ({ ...previous, [field]: "Choose an image file (PNG or JPG)." }));
      return;
    }
    if (file && file.size > MAX_SIGNATURE_BYTES) {
      setErrors((previous) => ({ ...previous, [field]: "The signature image must be 2 MB or smaller." }));
      return;
    }
    setFiles((previous) => ({ ...previous, [field]: file }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next = rules.fieldErrors(nameSchema, names) as Record<string, string>;
    // A new record needs both signatures: certificates print them.
    for (const { file, title } of SIGNERS) {
      if (!existing && !files[file]) next[file] = `Upload the ${title.toLowerCase()}'s signature.`;
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const input = {
      lga,
      chairmanName: names.chairmanName.trim(),
      secretaryName: names.secretaryName.trim(),
      chairmanSignature: files.chairmanSignature,
      secretarySignature: files.secretarySignature,
    };
    try {
      if (existing) await update.mutateAsync(input);
      else await register.mutateAsync(input);
      toast.success(existing ? "Signatory updated successfully!" : "Signatory created successfully!");
      setFiles({ chairmanSignature: null, secretarySignature: null });
    } catch (error) {
      toast.error(getErrorMessage(error, existing ? "Failed to update the signatory." : "Failed to create the signatory."));
    }
  };

  const handleDelete = async () => {
    try {
      await remove.mutateAsync(lga);
      setConfirmingDelete(false);
      toast.success("Signatory deleted successfully!");
      setFiles({ chairmanSignature: null, secretarySignature: null });
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete the signatory."));
    }
  };

  return (
    <StaffLayout
      title="Signatures"
      description={`The names and signatures printed on every certificate issued${lga ? ` for ${lga}` : ""}.`}
    >
      {!lga ? (
        <p role="alert" className={ALERT_ERROR}>
          No LGA was selected. Open this page from your dashboard.
        </p>
      ) : signatory.isLoading ? (
        <div className={CARD}>
          <LoadingState label="Loading signatory…" />
        </div>
      ) : signatory.isError ? (
        <p role="alert" className={ALERT_ERROR}>
          {getErrorMessage(signatory.error, "Could not load the signatory. Please refresh the page.")}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {!existing && (
            <p className={`${ALERT_WARNING} flex items-center gap-2`}>
              <PenLine className="h-4 w-4 shrink-0" aria-hidden="true" />
              No signatory is set up for {lga} yet. Add the chairman and secretary below.
            </p>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            {SIGNERS.map(({ name, file, title }) => (
              <section key={name} className={`${CARD} p-5 sm:p-6`}>
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600 ring-1 ring-inset ring-green-600/10">
                    <UserRound className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">{title}</h2>
                    <p className="text-xs text-gray-500">Signs every certificate as {title.toLowerCase()}</p>
                  </div>
                </div>
                <div className="space-y-5">
                  <div>
                    <label htmlFor={name} className={LABEL}>
                      Full name
                    </label>
                    <input
                      id={name}
                      value={names[name]}
                      onChange={(event) => {
                        setNames((previous) => ({ ...previous, [name]: event.target.value }));
                        setErrors((previous) => ({ ...previous, [name]: "" }));
                      }}
                      placeholder={`${title}'s full name`}
                      aria-invalid={Boolean(errors[name]) || undefined}
                      className={inputClass(Boolean(errors[name]))}
                    />
                    {errors[name] && <p className={FIELD_ERROR}>{errors[name]}</p>}
                  </div>
                  <SignatureInput
                    id={file}
                    label="Signature"
                    file={files[file]}
                    savedUrl={existing?.[file]}
                    error={errors[file]}
                    onChange={(next) => setFile(file, next)}
                  />
                </div>
              </section>
            ))}
          </div>

          <div className={`${CARD} flex flex-col-reverse gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5`}>
            {existing ? (
              <button type="button" onClick={() => setConfirmingDelete(true)} disabled={busy} className={BUTTON_DANGER_OUTLINE}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete signatory
              </button>
            ) : (
              <span />
            )}
            <button type="submit" disabled={busy} className={BUTTON_PRIMARY}>
              {(register.isPending || update.isPending) && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {existing ? "Save changes" : "Create signatory"}
            </button>
          </div>
        </form>
      )}

      {confirmingDelete && (
        <div className={MODAL_BACKDROP}>
          <div role="dialog" aria-modal="true" aria-labelledby="delete-signatory-title" className={MODAL_PANEL}>
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id="delete-signatory-title" className="text-lg font-semibold text-gray-900">
              Delete the signatory for {lga}?
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              Applications can't be approved until a new signatory is added.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmingDelete(false)} disabled={remove.isPending} className={BUTTON_SECONDARY}>
                Cancel
              </button>
              <button type="button" onClick={handleDelete} disabled={remove.isPending} className={BUTTON_DANGER}>
                {remove.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  );
};

export default Signatures;

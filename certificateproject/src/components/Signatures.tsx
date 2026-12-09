import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { z } from "zod";
import { Loader2, X } from "lucide-react";
import StateLogo from "../images/owode.jpeg";
import { useDeleteSignatory, useRegisterSignatory, useSignatory, useUpdateSignatory } from "@/api/signatory";
import { useUser } from "@/context/userContext";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { getErrorMessage, toApiError } from "@/lib/http";
import { getRole, homePathFor } from "@/lib/session";
import * as rules from "@/lib/validation";
import Toaster from "@/components/ui/Toaster";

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
    <div className="flex flex-col">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        ref={input}
        type="file"
        accept="image/*"
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.files?.[0] ?? null)}
        aria-invalid={Boolean(error) || undefined}
        className="border rounded-md p-2 mt-1 text-sm file:mr-3 file:rounded file:border-0 file:bg-green-600 file:px-3 file:py-1 file:text-white"
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {preview && (
        <div className="relative mt-3 w-fit">
          <img src={preview} alt={`${label} preview`} className="h-20 w-40 rounded border bg-white object-contain" />
          {file && (
            <button
              type="button"
              onClick={clear}
              aria-label={`Remove new ${label.toLowerCase()}`}
              className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white"
            >
              <X className="h-3 w-3" />
            </button>
          )}
          {!file && <p className="mt-1 text-xs text-gray-500">Saved signature. Choose a file to replace it.</p>}
        </div>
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
  const role = getRole();
  const home = role ? homePathFor(role) : "/officialscreen";

  const signatory = useSignatory(lga || undefined);
  const notFound = signatory.isError && toApiError(signatory.error).status === 404;
  const existing = signatory.data && !notFound ? signatory.data : null;

  const register = useRegisterSignatory();
  const update = useUpdateSignatory();
  const remove = useDeleteSignatory();
  const busy = register.isPending || update.isPending || remove.isPending;

  const [names, setNames] = useState({ chairmanName: "", secretaryName: "" });
  const [files, setFiles] = useState<Record<SignatureField, File | null>>({ chairmanSignature: null, secretarySignature: null });
  const [errors, setErrors] = useState<Record<string, string>>({});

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
    if (!window.confirm(`Delete the signatory for ${lga}? Certificates will print without signatures until a new one is added.`)) {
      return;
    }
    try {
      await remove.mutateAsync(lga);
      toast.success("Signatory deleted successfully!");
      setFiles({ chairmanSignature: null, secretarySignature: null });
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete the signatory."));
    }
  };

  return (
    <div className="min-h-screen bg-white px-4 sm:px-6 md:px-10 py-6 text-gray-900">
      <header className="flex justify-between items-center border-b border-gray-200 pb-3 mb-6">
        <div className="flex items-center space-x-2">
          <img src={StateLogo} alt="State Logo" className="w-8 h-8 rounded-full" />
          <span className="text-base sm:text-lg font-semibold text-gray-700">Obafemi Owode Local Government</span>
        </div>
        {user && (
          <div className="hidden sm:block text-right text-sm">
            <p className="font-semibold">{`${user.firstName ?? ""} ${user.lastName ?? ""}`}</p>
            {"position" in user && <p className="text-gray-400 font-medium text-xs">{String(user.position ?? "")}</p>}
          </div>
        )}
      </header>

      <h1 className="text-2xl font-bold mb-1 text-gray-800">Signatures{lga ? ` — ${lga}` : ""}</h1>
      <p className="mb-6 text-sm text-gray-500">These names and signatures are printed on every certificate issued for this LGA.</p>

      {!lga ? (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          No LGA was selected. Open this page from your dashboard.
        </p>
      ) : signatory.isLoading ? (
        <p role="status" className="flex items-center gap-2 text-sm text-gray-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading signatory...
        </p>
      ) : signatory.isError && !notFound ? (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {getErrorMessage(signatory.error, "Could not load the signatory. Please refresh the page.")}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-6" noValidate>
          {!existing && (
            <p className="rounded-md border border-yellow-200 bg-yellow-50 px-4 py-2 text-sm text-yellow-800">
              No signatory is set up for this LGA yet. Add one below.
            </p>
          )}

          <div className="grid gap-6 sm:grid-cols-2">
            {SIGNERS.map(({ name, title }) => (
              <div key={name} className="flex flex-col">
                <label htmlFor={name} className="font-medium">
                  {title} Name
                </label>
                <input
                  id={name}
                  value={names[name]}
                  onChange={(event) => {
                    setNames((previous) => ({ ...previous, [name]: event.target.value }));
                    setErrors((previous) => ({ ...previous, [name]: "" }));
                  }}
                  aria-invalid={Boolean(errors[name]) || undefined}
                  className={`border rounded-md p-2 mt-1 ${errors[name] ? "border-red-500" : "border-gray-300"}`}
                />
                {errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>}
              </div>
            ))}
            {SIGNERS.map(({ file, title }) => (
              <SignatureInput
                key={file}
                id={file}
                label={`${title} Signature`}
                file={files[file]}
                savedUrl={existing?.[file]}
                error={errors[file]}
                onChange={(next) => setFile(file, next)}
              />
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy}
              className="flex items-center rounded-md bg-green-700 px-5 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-60"
            >
              {(register.isPending || update.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {existing ? "Save changes" : "Create signatory"}
            </button>
            {existing && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                className="rounded-md border border-red-300 px-5 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                {remove.isPending ? "Deleting..." : "Delete"}
              </button>
            )}
            <Link to={home} className="rounded-md border border-gray-300 px-5 py-2 font-semibold text-gray-700 hover:bg-gray-50">
              Back
            </Link>
          </div>
        </form>
      )}
      <Toaster />
    </div>
  );
};

export default Signatures;

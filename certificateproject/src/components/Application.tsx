import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { AlertCircle, FileText, Loader2, X } from "lucide-react";
import {
  applicationsApi,
  findResumableApplication,
  isEditableApplication,
  useCreateApplication,
  useRefreshApplications,
  useUpdateApplication,
} from "@/api/applications";
import { useUser } from "@/context/userContext";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { getErrorMessage } from "@/lib/http";
import StaffLayout from "@/components/staff/StaffLayout";
import { ALERT_ERROR, BUTTON_PRIMARY, CARD, LABEL, inputClass as fieldClass } from "@/components/staff/styles";
import DateOfBirthInput from "@/components/ui/DateOfBirthInput";
import ApplicationSteps from "./application/ApplicationSteps";
import { DECLARATION } from "./application/applicationForm";
import { useFaceDetection } from "./application/useFaceDetection";
import {
  EMPTY_FORM,
  INPUT_FILTERS,
  MAX_FILE_BYTES,
  NO_SAVED_FILES,
  TEXT_FIELDS,
  applicationToForm,
  snapshotOf,
  toApplicationInput,
  validateApplication,
  type ApplicationFormValues,
  type ApplicationTextFields,
  type FormErrors,
  type SavedFiles,
} from "./application/applicationForm";

const inputClass = (hasError: boolean) => fieldClass(hasError);

const FILE_INPUT_CLASS =
  "block w-full cursor-pointer rounded-xl border border-dashed bg-gray-50/60 p-2 text-sm text-gray-600 transition hover:border-green-400 hover:bg-green-50/40 focus:outline-none focus:ring-4 focus:ring-green-500/10 file:mr-4 file:rounded-lg file:border-0 file:bg-green-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-green-700";

const FieldError = ({ id, message }: { id: string; message?: string }) =>
  message ? (
    <p id={id} className="text-xs text-red-600 mt-1">
      {message}
    </p>
  ) : null;

/**
 * Step 1 of the application: the form. "Save and Continue" creates the application
 * on the backend (or updates it when editing), then opens the review page.
 * Unpaid applications are loaded back from the backend, so users can continue on any device.
 */
const Application = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("id");
  const startNew = searchParams.get("new") === "1";
  const paymentStatus = searchParams.get("status");

  const createApplication = useCreateApplication();
  const updateApplication = useUpdateApplication();
  const refreshApplications = useRefreshApplications();
  const face = useFaceDetection();

  const [values, setValues] = useState<ApplicationFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [savedFiles, setSavedFiles] = useState<SavedFiles>(NO_SAVED_FILES);
  // Set once the backend has created the application; later saves become updates.
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [prefilling, setPrefilling] = useState(true);
  /** Set when fixing a rejected application: the reviewer's reason, or "" if none was given. */
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  /** A rejected application is resubmitted by saving it, so the declaration is confirmed here. */
  const [inReview, setInReview] = useState(false);
  /** Already paid for (rejected, or waiting for review): saving sends it to review, never to payment. */
  const resubmitting = rejectionReason !== null || inReview;
  const [declared, setDeclared] = useState(false);
  const savedSnapshot = useRef<string | null>(null);
  const loadedId = useRef<string | null>(null);
  const passportInput = useRef<HTMLInputElement>(null);
  const documentInput = useRef<HTMLInputElement>(null);

  const newPassportUrl = useObjectUrl(values.passport);
  const newDocumentUrl = useObjectUrl(values.docFromCommunityHead);
  const passportPreview = newPassportUrl ?? savedFiles.passport;
  const saving = createApplication.isPending || updateApplication.isPending;

  // Flutterwave sends the user back with ?status=successful after paying online.
  useEffect(() => {
    if (paymentStatus !== "successful") return undefined;
    void refreshApplications();
    toast.success("🎉 Payment confirmed successfully!");
    const timer = window.setTimeout(() => navigate("/successful"), 1000);
    return () => window.clearTimeout(timer);
  }, [paymentStatus, navigate, refreshApplications]);

  // Load the application being edited (?id=...) or resume the latest unpaid one.
  useEffect(() => {
    if (paymentStatus) {
      setPrefilling(false);
      return undefined;
    }
    if (startNew) {
      loadedId.current = null;
      savedSnapshot.current = null;
      setApplicationId(null);
      setValues(EMPTY_FORM);
      setSavedFiles(NO_SAVED_FILES);
      setRejectionReason(null);
      setPrefilling(false);
      return undefined;
    }
    if (editId && editId === loadedId.current) {
      setPrefilling(false);
      return undefined;
    }

    let active = true;
    setPrefilling(true);
    (async () => {
      try {
        const app = editId
          ? await applicationsApi.get(editId)
          : findResumableApplication(await applicationsApi.listMine());
        if (!active || !app) return;

        if (!isEditableApplication(app)) {
          toast.info("This application has been approved and can no longer be changed.");
          navigate("/dashboard", { replace: true });
          return;
        }

        const formValues = applicationToForm(app);
        loadedId.current = app._id;
        savedSnapshot.current = snapshotOf(formValues);
        setApplicationId(app._id);
        setValues(formValues);
        setSavedFiles({ passport: app.passport || null, docFromCommunityHead: app.docFromCommunityHead || null });
        setRejectionReason(app.status === "rejected" ? (app.rejectionReason ?? "") : null);
        setInReview(app.status === "pending");

        if (!editId) {
          navigate(`/application?id=${encodeURIComponent(app._id)}`, { replace: true });
          toast.info("We found your unpaid application. Continue where you left off.");
        }
      } catch (error) {
        if (active) toast.error(getErrorMessage(error, "Could not load your saved application."));
      } finally {
        if (active) setPrefilling(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [editId, startNew, paymentStatus, navigate]);

  const setField = <K extends keyof ApplicationFormValues>(name: K, value: ApplicationFormValues[K]) => {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: "" }));
  };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    const name = event.target.name as keyof ApplicationTextFields;
    const filter = INPUT_FILTERS[name];
    if (filter && !filter.test(event.target.value)) return;
    setField(name, event.target.value);
  };

  const handlePassportChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setErrors((previous) => ({ ...previous, passport: "File too large. Max size is 3MB." }));
      input.value = "";
      return;
    }

    const result = await face.checkFace(file);
    if (!result.valid) {
      toast.error(result.message);
      setErrors((previous) => ({ ...previous, passport: result.message }));
      input.value = "";
      return;
    }
    toast.success(result.message);
    setField("passport", file);
  };

  const removePassport = () => {
    setField("passport", null);
    setSavedFiles((previous) => ({ ...previous, passport: null }));
    if (passportInput.current) passportInput.current.value = "";
  };

  const handleDocumentChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error("File too large. Max size is 3MB.");
      input.value = "";
      return;
    }
    setField("docFromCommunityHead", file);
  };

  const removeDocument = () => {
    setField("docFromCommunityHead", null);
    if (documentInput.current) documentInput.current.value = "";
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validateApplication(values, savedFiles);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }

    if (resubmitting && applicationId) {
      if (!declared) {
        toast.error("Please tick the declaration to resubmit.");
        return;
      }
      try {
        // Saving a paid application sends it (back) for review with status "pending", even unchanged.
        await updateApplication.mutateAsync({ id: applicationId, input: toApplicationInput(values) });
        toast.success(inReview ? "Application updated." : "Application updated and sent back for review.");
        navigate("/dashboard");
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not resubmit your application. Please try again."));
      }
      return;
    }

    try {
      let id = applicationId;
      if (!id) {
        id = (await createApplication.mutateAsync(toApplicationInput(values)))._id;
        loadedId.current = id;
        setApplicationId(id);
        // Keep the ID in this page's URL so "Back" from review edits it instead of creating a duplicate.
        navigate(`/application?id=${encodeURIComponent(id)}`, { replace: true });
      } else if (snapshotOf(values) !== savedSnapshot.current) {
        await updateApplication.mutateAsync({ id, input: toApplicationInput(values) });
      }
      savedSnapshot.current = snapshotOf(values);
      navigate(`/application/${encodeURIComponent(id)}/review`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not reach the application server. Check your connection and try again."));
    }
  };

  const describedBy = (name: keyof ApplicationFormValues) => (errors[name] ? `${name}-error` : undefined);

  return (
    <StaffLayout
      title="Apply for Certificate"
      description="Fill in your personal details below to apply."
      back={{ to: "/dashboard", label: "Back to dashboard" }}
      width="narrow"
    >
      {face.status === "loading" && (
        <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3" role="status">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-blue-400 mr-2" aria-hidden="true" />
            <p className="text-sm text-blue-700">Preparing photo check...</p>
          </div>
        </div>
      )}

      <div className={`${CARD} p-4 sm:p-8`}>
          {/* No payment step when fixing a rejected application: it was already paid for. */}
          {!resubmitting && <ApplicationSteps current={1} />}
          <p className="mb-6 rounded-xl bg-gray-50 px-4 py-2.5 text-xs text-gray-500">
            Your details are saved when you click Save and Continue, so you can finish on any device.
          </p>

          {rejectionReason !== null && (
            <div className={`${ALERT_ERROR} mb-4`} role="alert">
              <p className="font-semibold">This application was rejected.</p>
              <p className="mt-1">{rejectionReason ? `Reason: ${rejectionReason}` : "No reason was given."}</p>
              <p className="mt-1">
                Correct your details, then resubmit it for review. You won&apos;t be charged again.
              </p>
            </div>
          )}

          {inReview && (
            <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800" role="status">
              <p className="font-semibold">This application is waiting for review.</p>
              <p className="mt-1">Changes you save go to the official reviewing it. You won&apos;t be charged again.</p>
            </div>
          )}

          {applicationId && !resubmitting && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-800">
              <span>You are editing your saved application.</span>
              <Link to="/application?new=1" className="font-semibold underline hover:text-sky-950">
                Start a new application instead
              </Link>
            </div>
          )}

          {prefilling && (
            <div className="mb-4 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-600" role="status">
              Checking for a saved application...
            </div>
          )}

          {user && (
            <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800">
              You are filling this application as: <span className="font-semibold">{user.email}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div>
              <label htmlFor="fullNames" className={LABEL}>
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="fullNames"
                type="text"
                name="fullNames"
                autoComplete="name"
                value={values.fullNames}
                onChange={handleTextChange}
                placeholder="John Doe"
                aria-invalid={Boolean(errors.fullNames) || undefined}
                aria-describedby={describedBy("fullNames")}
                className={inputClass(Boolean(errors.fullNames))}
              />
              <FieldError id="fullNames-error" message={errors.fullNames} />
            </div>

            <div>
              <label id="dateOfBirth-label" htmlFor="dateOfBirth" className={LABEL}>
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <DateOfBirthInput
                id="dateOfBirth"
                labelledBy="dateOfBirth-label"
                value={values.dateOfBirth}
                onChange={(value) => setField("dateOfBirth", value)}
                invalid={Boolean(errors.dateOfBirth)}
                describedBy={describedBy("dateOfBirth")}
              />
              <FieldError id="dateOfBirth-error" message={errors.dateOfBirth} />
            </div>

            {TEXT_FIELDS.map((field) => (
              <div key={field.name}>
                <label htmlFor={field.name} className={LABEL}>
                  {field.label}
                  {field.required && <span className="text-red-500"> *</span>}
                </label>
                <input
                  id={field.name}
                  type="text"
                  inputMode={field.inputMode}
                  name={field.name}
                  value={values[field.name]}
                  onChange={handleTextChange}
                  placeholder={field.placeholder}
                  aria-invalid={Boolean(errors[field.name]) || undefined}
                  aria-describedby={describedBy(field.name)}
                  className={inputClass(Boolean(errors[field.name]))}
                />
                <FieldError id={`${field.name}-error`} message={errors[field.name]} />
              </div>
            ))}

            <div>
              <label htmlFor="currentAddress" className={LABEL}>
                Current Address <span className="text-red-500">*</span>
              </label>
              <input
                id="currentAddress"
                type="text"
                name="currentAddress"
                autoComplete="street-address"
                value={values.currentAddress}
                onChange={handleTextChange}
                placeholder="No 2, Moon Street, Akute"
                aria-invalid={Boolean(errors.currentAddress) || undefined}
                aria-describedby={describedBy("currentAddress")}
                className={inputClass(Boolean(errors.currentAddress))}
              />
              <FieldError id="currentAddress-error" message={errors.currentAddress} />
            </div>

            <div className="mt-6">
              <label htmlFor="docFromCommunityHead" className={LABEL}>
                Document from Community Head <span className="text-gray-400 text-xs">(Optional)</span>
              </label>
              <input
                id="docFromCommunityHead"
                ref={documentInput}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={handleDocumentChange}
                className={`${FILE_INPUT_CLASS} border-gray-300 focus:ring-2 focus:ring-green-600`}
              />

              {values.docFromCommunityHead && (
                <div className="mt-3 flex items-center gap-3">
                  {values.docFromCommunityHead.type.startsWith("image/") && newDocumentUrl ? (
                    <div className="relative">
                      <img src={newDocumentUrl} alt="Selected document" className="w-20 h-20 object-cover rounded-md border" />
                      <button
                        type="button"
                        onClick={removeDocument}
                        aria-label="Remove document"
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="relative flex items-center gap-2 border p-2 rounded-md bg-gray-50">
                      <FileText className="h-6 w-6 text-gray-600" aria-hidden="true" />
                      <span className="text-xs text-green-600 font-medium truncate max-w-[160px]">
                        {values.docFromCommunityHead.name}
                      </span>
                      <button
                        type="button"
                        onClick={removeDocument}
                        aria-label="Remove document"
                        className="ml-auto bg-red-500 hover:bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!values.docFromCommunityHead && savedFiles.docFromCommunityHead && (
                <p className="mt-2 text-xs text-gray-600">
                  Saved document:{" "}
                  <a
                    href={savedFiles.docFromCommunityHead}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-green-700 underline"
                  >
                    view
                  </a>{" "}
                  (upload a new file to replace it)
                </p>
              )}

              <p className="text-xs text-gray-500 font-medium mt-2">Supported formats: PDF, images, Word (Max: 3MB)</p>
            </div>

            <div>
              <label htmlFor="passport" className={LABEL}>
                Passport Photograph <span className="text-red-500">*</span>{" "}
                {face.status === "ready" && <span className="text-green-600 text-xs">(Headshot check on)</span>}
              </label>
              <input
                id="passport"
                ref={passportInput}
                type="file"
                accept="image/*"
                onChange={handlePassportChange}
                disabled={face.checking}
                aria-invalid={Boolean(errors.passport) || undefined}
                aria-describedby={describedBy("passport")}
                className={`${FILE_INPUT_CLASS} ${face.checking ? "opacity-50 cursor-not-allowed" : ""} ${
                  errors.passport ? "border-red-600" : "border-gray-300"
                }`}
              />
              <FieldError id="passport-error" message={errors.passport} />

              {face.checking && (
                <p className="mt-2 flex items-center gap-2 text-sm text-gray-600" role="status">
                  <Loader2 className="h-4 w-4 animate-spin text-green-600" aria-hidden="true" />
                  Checking your photo...
                </p>
              )}

              {passportPreview && (
                <div className="relative inline-block mt-3">
                  <img src={passportPreview} alt="Passport preview" className="w-24 h-24 object-cover rounded-lg border" />
                  <button
                    type="button"
                    onClick={removePassport}
                    aria-label="Remove passport photo"
                    className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow hover:bg-gray-100"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <p className="text-xs text-gray-500 font-medium mt-1">
                Maximum file size: 3MB. A passport-style headshot: just your head and shoulders, facing the camera.
              </p>
            </div>

            {resubmitting && (
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  declared ? "border-green-500 bg-green-50/70 ring-4 ring-green-500/10" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={declared}
                  onChange={(event) => setDeclared(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-green-700"
                />
                <span className="text-sm text-gray-700">{DECLARATION}</span>
              </label>
            )}

            <button
              type="submit"
              disabled={saving || prefilling || (resubmitting && !declared)}
              className={`${BUTTON_PRIMARY} w-full py-3`}
            >
              {saving && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
              {saving ? "Saving..." : inReview ? "Save changes" : resubmitting ? "Save and resubmit for review" : "Save and Continue"}
            </button>
          </form>
      </div>
    </StaffLayout>
  );
};

export default Application;

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { AlertCircle, ArrowLeft, FileText, Loader2, X } from "lucide-react";
import Bg from "../images/Bg.png";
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
import ApplicantHeader from "@/components/layout/ApplicantHeader";
import DateOfBirthInput from "@/components/ui/DateOfBirthInput";
import ApplicationSteps from "./application/ApplicationSteps";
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

const inputClass = (hasError: boolean) =>
  `w-full px-4 py-2 rounded-lg border font-medium focus:ring-2 focus:outline-none ${
    hasError ? "border-red-600 focus:ring-red-600" : "border-gray-300 focus:ring-green-600"
  }`;

const FILE_INPUT_CLASS =
  "block w-full text-sm text-gray-700 border font-medium rounded-lg cursor-pointer focus:outline-none file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-green-600 file:text-white hover:file:bg-green-700";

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
          toast.info("This application has already been paid for and can no longer be edited.");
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
    <div className="min-h-screen bg-cover bg-center bg-no-repeat bg-fixed" style={{ backgroundImage: `url(${Bg})` }}>
      <ApplicantHeader />

      {face.status === "loading" && (
        <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mx-4 mt-4 rounded" role="status">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-blue-400 mr-2" aria-hidden="true" />
            <p className="text-sm text-blue-700">Preparing photo check...</p>
          </div>
        </div>
      )}

      <Link
        to="/dashboard"
        className="flex w-fit items-center gap-2 text-gray-600 hover:text-gray-900 mt-6 mx-auto sm:ml-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        <span className="text-sm font-medium">Back</span>
      </Link>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="p-6 sm:p-8 bg-white rounded-xl shadow-md">
          <ApplicationSteps current={1} />
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Apply for Certificate</h1>
            <p className="text-gray-600 font-medium text-sm">Fill in your personal details below to apply</p>
            <p className="text-gray-500 text-xs mt-1">
              Your details are saved when you click Save and Continue, so you can finish on any device.
            </p>
          </div>

          {rejectionReason !== null && (
            <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              <p className="font-semibold">This application was rejected.</p>
              <p className="mt-1">{rejectionReason ? `Reason: ${rejectionReason}` : "No reason was given."}</p>
              <p className="mt-1">
                Correct your details, then save and resubmit it for review. You won&apos;t be charged again.
              </p>
            </div>
          )}

          {applicationId && rejectionReason === null && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-800">
              <span>You are editing your saved application.</span>
              <Link to="/application?new=1" className="font-semibold underline hover:text-blue-950">
                Start a new application instead
              </Link>
            </div>
          )}

          {prefilling && (
            <div className="mb-4 rounded-md border border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-600" role="status">
              Checking for a saved application...
            </div>
          )}

          {user && (
            <div className="bg-green-50 text-green-800 text-sm font-medium px-4 py-2 rounded-md mb-4 border border-green-200">
              You are filling this application as: <span className="font-semibold">{user.email}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div>
              <label htmlFor="fullNames" className="block text-sm font-medium text-gray-700 mb-1">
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
              <label id="dateOfBirth-label" htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700 mb-1">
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
                <label htmlFor={field.name} className="block text-sm font-medium text-gray-700 mb-1">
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
              <label htmlFor="currentAddress" className="block text-sm font-medium text-gray-700 mb-1">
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
              <label htmlFor="docFromCommunityHead" className="block text-sm font-medium text-gray-700 mb-2">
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
              <label htmlFor="passport" className="block text-sm font-medium text-gray-700 mb-2">
                Passport Photograph <span className="text-red-500">*</span>{" "}
                {face.status === "ready" && <span className="text-green-600 text-xs">(Face Detection Enabled)</span>}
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
                Maximum file size: 3MB. Photo must contain exactly one face.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving || prefilling}
              className="w-full flex justify-center items-center gap-2 font-semibold py-3 rounded-lg transition-colors text-white bg-green-700 hover:bg-green-800 disabled:bg-green-500 disabled:cursor-not-allowed"
            >
              {saving && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
              {saving ? "Saving..." : "Save and Continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Application;

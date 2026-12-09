import axios from "axios";

// TODO(refactor branch): drive this from VITE_API_BASE_URL everywhere.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://certapp-aae046f75d3f.herokuapp.com";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

export const PAYMENT_METHODS = {
  ONLINE: "ONLINE",
  TRANSFER: "TRANSFER",
};

const FILE_FIELDS = ["passport", "docFromCommunityHead"];

/**
 * Normalises form values into the multipart body the backend expects.
 * File fields are only sent when the user picked a new file, so an update
 * keeps the passport/document already stored on the backend.
 */
const toMultipart = (formData) => {
  const cleaned = { ...formData };
  if (cleaned.stateOfOrigin?.toLowerCase() === "ogun") {
    cleaned.isResidentOfOgun = null;
    cleaned.lgaOfResident = null;
  }

  const body = new FormData();
  Object.entries(cleaned).forEach(([key, value]) => {
    if (FILE_FIELDS.includes(key) && !(value instanceof Blob)) return;
    if (value !== null && value !== undefined && value !== "") {
      body.append(key, value);
    }
  });
  return body;
};

const extractApplication = (res) => {
  const application = res.data?.data?.application ?? res.data?.data;
  const applicationId = application?._id ?? application?.id ?? res.data?.data?.applicationId;
  if (!res.data?.success || !applicationId) {
    throw new Error(res.data?.message || "The application could not be saved.");
  }
  return { applicationId, application };
};

/** POST /api/v1/application -> { applicationId, application } (status "pending_payment") */
export const createApplication = async (formData) =>
  extractApplication(
    await axios.post(`${API_BASE_URL}/api/v1/application`, toMultipart(formData), {
      headers: authHeaders(),
    })
  );

/**
 * PATCH /api/v1/application/:id
 * NOTE: not in the Postman collection yet. The backend needs to expose this
 * (multipart, same fields as create, allowed while status is "pending_payment").
 */
export const updateApplication = async (applicationId, formData) =>
  extractApplication(
    await axios.patch(
      `${API_BASE_URL}/api/v1/application/${encodeURIComponent(applicationId)}`,
      toMultipart(formData),
      { headers: authHeaders() }
    )
  );

/** GET /api/v1/application/:id */
export const getApplication = async (applicationId) =>
  extractApplication(
    await axios.get(`${API_BASE_URL}/api/v1/application/${encodeURIComponent(applicationId)}`, {
      headers: authHeaders(),
    })
  ).application;

/** GET /api/v1/application -> the signed-in user's applications */
export const getUserApplications = async () => {
  const res = await axios.get(`${API_BASE_URL}/api/v1/application`, { headers: authHeaders() });
  return res.data?.data?.applications ?? [];
};

/** The most recent application still waiting for payment (i.e. still editable), if any. */
export const findResumableApplication = (applications) =>
  [...applications]
    .filter((app) => app.status === "pending_payment")
    .sort((a, b) => new Date(b.updatedAt ?? b.createdAt) - new Date(a.updatedAt ?? a.createdAt))[0] ?? null;

/**
 * POST /api/v1/application/:id/payment  { paymentMethod: "ONLINE" | "TRANSFER" }
 *
 * ONLINE   -> { paymentMethod, txRef, paymentLink }
 * TRANSFER -> { paymentMethod, applicationId, paymentData: { accountNumber, accountName, expiryDateTime, expiryTime } }
 */
export const payForApplication = async (applicationId, paymentMethod) => {
  const res = await axios.post(
    `${API_BASE_URL}/api/v1/application/${encodeURIComponent(applicationId)}/payment`,
    { paymentMethod },
    { headers: authHeaders() }
  );
  if (!res.data?.success) {
    throw new Error(res.data?.message || "Unable to start payment.");
  }
  return res.data.data;
};

export const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  (error?.response?.status
    ? `Request failed (HTTP ${error.response.status}). Please try again.`
    : error?.message && !/network/i.test(error.message)
      ? error.message
      : fallback);

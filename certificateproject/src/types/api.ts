/**
 * Backend data shapes, taken from the Postman collection's example responses.
 * Types marked "UNCONFIRMED" have no example in the collection: their fields are
 * inferred from how the existing screens read them. Confirm them against real
 * responses when the screen that uses them is ported.
 */

/** Every endpoint wraps its payload in this envelope. */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export type ISODateString = string;

interface MongoDocument {
  _id: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

// ---------------------------------------------------------------- users & staff

export type UserVerificationState = "pending" | "verified" | (string & {});

export interface User extends MongoDocument {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phone: string;
  state: UserVerificationState;
}

export type StaffRole = "admin" | "super_admin";

export interface Admin extends MongoDocument {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: StaffRole;
  lga: string;
  position: string;
  staffID: string;
  /** True until they sign in and replace the emailed password. */
  mustResetPassword?: boolean;
}

// ---------------------------------------------------------------- applications

export type ApplicationStatus = "pending_payment" | "pending" | "approved" | "rejected";

export interface Application extends MongoDocument {
  fullNames: string;
  dateOfBirth?: ISODateString;
  // The form's fields (see application/applicationForm.ts).
  placeOfOrigin?: string;
  homeAddress?: string;
  /** Only when different from the home address. */
  residentialAddress?: string;
  placeOfBirth?: string;
  fatherName?: string;
  fatherHomeAddress?: string;
  motherName?: string;
  motherHomeAddress?: string;
  motherMaidenName?: string;
  purpose?: string;
  phone?: string;
  fatherPhone?: string;
  communityHeadName?: string;
  communityHeadContact?: string;
  /** URL of the letter from the community head, when one was uploaded. */
  communityHeadDocument?: string | null;
  passport: string;
  passportPublicId?: string;
  lga: string;
  stateOfOrigin: string;
  isResidentOfOgun: boolean | null;
  lgaOfResident: string | null;
  status: ApplicationStatus;
  pendingPaymentLink: string | null;
  pendingApprovalRejectionDate: ISODateString | null;
  rejectionReason?: string;
  user: string;
}

/** Fields sent when creating/updating an application (multipart). Empty optionals are left out. */
export interface ApplicationInput {
  fullNames: string;
  placeOfOrigin: string;
  homeAddress: string;
  residentialAddress?: string;
  dateOfBirth: string;
  placeOfBirth: string;
  fatherName: string;
  fatherHomeAddress: string;
  motherName: string;
  motherHomeAddress?: string;
  motherMaidenName: string;
  purpose: string;
  phone: string;
  fatherPhone?: string;
  communityHeadName?: string;
  communityHeadContact?: string;
  /** Files are only sent when a new one was picked; otherwise the stored one is kept. */
  passport?: File | null;
  communityHeadDocument?: File | null;
}

export type PaymentMethod = "ONLINE" | "TRANSFER";

export interface TransferAccount {
  accountNumber: string;
  accountName: string;
  expiryDateTime?: string;
  expiryTime?: string;
  /** Naira to transfer. Not always returned yet; the transfer page falls back to the standard fee. */
  amount?: number | string;
  /** Not always returned yet; the transfer page falls back to Parallex Bank. */
  bankName?: string;
}

/** `amount` (naira) is returned by the verification-code payment; the application payment may omit it. */
export type PaymentInitiation =
  | { paymentMethod: "ONLINE"; txRef: string; paymentLink: string; amount?: number | string }
  | { paymentMethod: "TRANSFER"; applicationId: string; paymentData: TransferAccount; amount?: number | string };

/** POST /certificate/request-verification/:id: ONLINE goes through Flutterwave, TRANSFER through the partner. */
export interface VerificationPayment {
  amount?: number | string;
  /** ONLINE */
  txRef?: string;
  paymentLink?: string;
  /** TRANSFER */
  certificateId?: string;
  paymentData?: TransferAccount | { data?: TransferAccount };
}

export interface ApplicationSummary {
  totalApplications: number;
  totalApproved: number;
  totalRejected: number;
  totalPending: number;
  todayCount: number;
  todayApproved: number;
  todayRejected: number;
  todayPending: number;
}

export interface ApplicationFilters {
  status?: ApplicationStatus;
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  state?: string;
  lga?: string;
}

// ---------------------------------------------------------------- certificates

export interface Certificate extends MongoDocument {
  certificateRef: string;
  certificateHash: string;
  isRevoked: boolean;
  revocationReason?: string;
  isVerificationCodeGenerated: boolean;
  isVerificationPaymentPending: boolean;
  user: string;
  application: Application;
}

/** UNCONFIRMED: approving official, when the backend includes it. */
export interface ApprovedBy {
  firstName?: string;
  lastName?: string;
  lga?: string;
}

/** A certificate as the public verification endpoints return it. UNCONFIRMED extras. */
export interface VerifiedCertificate extends Omit<Certificate, "application"> {
  application: Application & { approvedBy?: ApprovedBy };
  approvedBy?: ApprovedBy;
}

/** Public QR check: whether the hash belongs to a valid certificate, and that certificate. */
export interface HashCheck {
  certificateValid: boolean;
  certificate?: VerifiedCertificate;
}

// ---------------------------------------------------------------- settings

export interface FeeRule {
  percent: number;
  flat: number;
  cap: number | null;
  vatPercent: number;
}

export interface PaymentSettings {
  applicationAmount: number;
  certificateAmount: number;
  platformFee: number;
  flutterwave: FeeRule;
  partner: FeeRule;
}

/** UNCONFIRMED: inferred from Signatures.jsx / ApproveApplications.jsx. */
export interface Signatory {
  lga: string;
  chairmanName?: string;
  secretaryName?: string;
  chairmanSignature?: string;
  secretarySignature?: string;
}

export interface SignatoryInput {
  lga: string;
  /** Optional. On update, a name left out is cleared. */
  chairmanName?: string;
  secretaryName?: string;
  chairmanSignature?: File | null;
  secretarySignature?: File | null;
}

/** UNCONFIRMED: inferred from AuditLogs.jsx. */
export interface AuditLog {
  _id: string;
  action?: string;
  admin?: Partial<Admin> | null;
  targetType?: string;
  targetId?: string;
  /** An object, or sometimes a JSON string. */
  details?: unknown;
  ip?: string;
  userAgent?: string;
  createdAt: ISODateString;
}

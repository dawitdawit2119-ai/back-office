/** Contracts of the CS KYC review queue (backend: src/api/endpoints/onboarding.py, cs_router at /cs/onboarding). */

export type OnboardingStatus =
  | "email_unverified"
  | "documents_required"
  | "submitted"
  | "changes_requested"
  | "rejected"
  | "approved";

export const ONBOARDING_STATUSES: OnboardingStatus[] = [
  "submitted",
  "changes_requested",
  "documents_required",
  "email_unverified",
  "rejected",
  "approved",
];

/** States in which CS can reject or request changes. Approve needs `submitted`. */
export const REVIEWABLE_STATUSES: OnboardingStatus[] = [
  "submitted",
  "documents_required",
  "changes_requested",
];

/** Only shippers and transporters can self-register. */
export type SignupOrganizationType = "shipper" | "transporter";

export type OrganizationTypeValue = "shipper" | "transporter" | "backoffice" | "clearing_agent";

export type KycDocumentType =
  | "trade_licence"
  | "authorised_contact_person_company_id"
  | "libre"
  | "driver_id"
  | "driver_license"
  | "other";

export type KycDocumentStatus = "approved" | "pending" | "in_active";

export type RequiredDocumentStateValue = "missing" | "pending" | "approved" | "rejected" | "expired";

export type OnboardingQueueItem = {
  organization_id: number;
  organization_name: string | null;
  organization_type: OrganizationTypeValue;
  status: OnboardingStatus;
  tin: string | null;
  trade_licence_number: string | null;
  owner_email: string | null;
  owner_name: string | null;
  created_at: string;
  email_verified_at: string | null;
  submitted_at: string | null;
  submission_count: number;
  waiting_since: string;
};

export type OnboardingQueueResponse = {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: OnboardingQueueItem[];
};

export type OnboardingQueueParams = {
  page?: number;
  per_page?: number;
  status?: OnboardingStatus;
  type?: SignupOrganizationType;
  /** YYYY-MM-DD, submitted (or signed up) on/after */
  date_from?: string;
  /** YYYY-MM-DD, submitted (or signed up) on/before */
  date_to?: string;
  /** company name, owner email, TIN or licence */
  search?: string;
};

export type ApplicantUser = {
  id: number;
  email: string;
  phone: string | null;
  first_name: string | null;
  last_name: string | null;
  username: string;
  created_at: string | null;
};

export type RequiredDocumentState = {
  document_type: KycDocumentType;
  state: RequiredDocumentStateValue;
  document_id: number | null;
  uploaded_at: string | null;
  expired_at: string | null;
  rejection_reason: string | null;
};

export type ReviewDocument = {
  id: number;
  document_type: KycDocumentType;
  status: KycDocumentStatus;
  rejection_reason: string | null;
  expired_at: string | null;
  file_ext: string | null;
  presigned_url: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type DuplicateField = "tin" | "trade_licence_number" | "email" | "phone";

export type DuplicateMatch = {
  field: DuplicateField | string;
  value: string;
  organization_id: number;
  organization_name: string | null;
  organization_type: OrganizationTypeValue | null;
  /** null = organization created by CS (no onboarding) */
  onboarding_status: OnboardingStatus | null;
  matched_on: "organization" | "user" | string;
};

export type OnboardingDetail = {
  organization: {
    id: number;
    type: OrganizationTypeValue;
    name: string | null;
    email: string | null;
    phone: string | null;
  };
  status: OnboardingStatus;
  tin: string | null;
  trade_licence_number: string | null;
  signup_ip: string | null;
  owner: ApplicantUser | null;
  users: ApplicantUser[];
  required_documents: RequiredDocumentState[];
  documents: ReviewDocument[];
  all_required_approved: boolean;
  duplicates: DuplicateMatch[];
  review_reason: string | null;
  created_at: string;
  email_verified_at: string | null;
  submitted_at: string | null;
  submission_count: number;
  reviewed_at: string | null;
  reviewed_by_user_id: number | null;
  approved_at: string | null;
  approved_by_user_id: number | null;
};

export type OnboardingReviewResult = {
  status: boolean;
  success_message?: string;
  result: {
    organization_id: number;
    status: OnboardingStatus;
    reviewed_at: string | null;
    approved_at: string | null;
  };
};

export type DocumentRejection = { document_id: number; reason: string };

/** Backend limits (schemas/onboarding.py). */
export const REVIEW_REASON_MIN = 5;
export const REVIEW_REASON_MAX = 1000;
export const DOCUMENT_REASON_MIN = 3;
export const DOCUMENT_REASON_MAX = 500;
export const MAX_DOCUMENT_REJECTIONS = 20;

/**
 * Types for the CS document-verification queue.
 * Contract: platform-backend/docs/document-verification.md (§2, §3, §5, §6, §7).
 */

export const SUBJECT_TYPES = ["org_document", "ship_document", "manual_payment"] as const;
export type SubjectType = (typeof SUBJECT_TYPES)[number];

export const DOC_TYPES = [
  "trade_licence",
  "authorised_contact_person_company_id",
  "libre",
  "driver_id",
  "driver_license",
  "bill_of_lading",
  "packing_list",
  "commission_receipt",
  "other",
] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const VERIFICATION_STATUSES = [
  "pending_review",
  "auto_approved",
  "approved",
  "rejected",
  "superseded",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const RISK_LEVELS = ["high", "medium", "low"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const CHECK_STATUSES = ["fail", "warn", "skipped", "pass"] as const;
export type CheckStatus = (typeof CHECK_STATUSES)[number];

export const CHECK_CODES = [
  "required_fields",
  "expiry_valid",
  "tin_format",
  "tin_matches_org",
  "name_matches_org",
  "name_matches_person",
  "licence_unique",
  "container_check_digit",
  "containers_match_ship",
  "bl_unique",
  "weights_match_ship",
  "plate_vin_match_truck",
  "amount_matches_payment",
  "reference_unique",
  "payment_date_plausible",
  "file_duplicate",
  "external_bank_lookup",
  "external_carrier_lookup",
] as const;
export type CheckCode = (typeof CHECK_CODES)[number];

export const REASON_CODES = [
  "unreadable",
  "wrong_document",
  "expired",
  "name_mismatch",
  "number_mismatch",
  "containers_mismatch",
  "amount_mismatch",
  "suspected_fraud",
  "duplicate",
  "other",
] as const;

export const TABS = ["queue", "spot_checks", "decided"] as const;
export type VerificationTab = (typeof TABS)[number];

export const ASSIGNED_FILTERS = ["any", "me", "unassigned"] as const;
export type AssignedFilter = (typeof ASSIGNED_FILTERS)[number];

export const RULE_MODES = ["shadow", "auto", "off"] as const;
export type RuleMode = (typeof RULE_MODES)[number];

export const BANKS = ["cbe", "telebirr", "cbe_birr", "awash", "dashen", "abyssinia", "other"] as const;

/** One automatic check result (§3). */
export type CheckResult = {
  code: string;
  status: CheckStatus;
  message?: string | null;
  details?: Record<string, unknown> | null;
};

/** Declared / confirmed field values (§2). Lists for container numbers, numbers for amounts. */
export type FieldValues = Record<string, unknown>;

/** Summary object embedded in document responses (§5). */
export type VerificationSummary = {
  id: number;
  status: VerificationStatus | string;
  risk_level?: RiskLevel | string | null;
  checks?: CheckResult[] | null;
  failed_checks?: string[] | null;
  due_at?: string | null;
};

export type SubjectLink = { kind: string; id: number | string } | null;

/** Queue row / record (§5 + §7 list item extras). Optional fields are tolerated on purpose. */
export type VerificationItem = {
  id: number;
  subject_type: SubjectType | string;
  subject_id: number;
  doc_type: DocType | string;
  organization_id?: number | null;
  organization_name?: string | null;
  status: VerificationStatus | string;
  declared_fields?: FieldValues | null;
  confirmed_fields?: FieldValues | null;
  extracted_fields?: FieldValues | null;
  extraction_provider?: string | null;
  checks?: CheckResult[] | null;
  failed_checks?: string[] | null;
  risk_level?: RiskLevel | string | null;
  file_sha256?: string | null;
  proposed_decision?: "auto_approve" | "review" | string | null;
  rule_mode_at_decision?: RuleMode | string | null;
  spot_check?: boolean | null;
  assigned_to_user_id?: number | null;
  /** "assignee name" in §7 — accepted under either key. */
  assigned_to_name?: string | null;
  assignee_name?: string | null;
  due_at?: string | null;
  decided_by_user_id?: number | null;
  decided_by_name?: string | null;
  decided_at?: string | null;
  decision_source?: "rule" | "human" | string | null;
  rejection_reason_code?: string | null;
  decision_note?: string | null;
  checks_ran_at?: string | null;
  created_at?: string | null;
  document_url?: string | null;
  file_ext?: string | null;
  content_type?: string | null;
  subject_link?: SubjectLink;
};

export type HistoryEntry = {
  action?: string | null;
  event?: string | null;
  user_id?: number | null;
  user_name?: string | null;
  actor_name?: string | null;
  at?: string | null;
  created_at?: string | null;
  note?: string | null;
  details?: Record<string, unknown> | null;
};

/** GET /cs/verifications/{id}. */
export type VerificationDetail = VerificationItem & {
  history?: HistoryEntry[] | null;
  related?: Record<string, unknown> | null;
};

export type VerificationListResponse = {
  items: VerificationItem[];
  total?: number;
  page?: number;
  per_page?: number;
  pages?: number;
};

export type VerificationListParams = {
  tab?: VerificationTab;
  status?: string;
  doc_type?: string;
  subject_type?: string;
  risk_level?: string;
  assigned?: AssignedFilter;
  organization_id?: number;
  overdue?: boolean;
  search?: string;
  page?: number;
  per_page?: number;
};

export type ReasonOption = { code: string; label_en?: string | null };

export type ShadowAgreement = {
  doc_type: string;
  /** 0..1 */
  rate: number | null;
  decisions: number | null;
  agreed: number | null;
};

/** Normalised GET /cs/verifications/stats. */
export type VerificationStats = {
  pending: number | null;
  overdue: number | null;
  spot_checks: number | null;
  /** minutes */
  avg_decision_minutes: number | null;
  /** 0..1 */
  auto_approval_rate: number | null;
  shadow_agreement: Record<string, ShadowAgreement>;
};

export type VerificationSetting = {
  doc_type: string;
  mode: RuleMode;
  /** 0..1 */
  spot_check_rate: number;
  min_completed_shipments: number;
  sla_hours: number;
  /** true when the backend returned no row for this type and we show defaults. */
  is_default?: boolean;
};

export type ApprovePayload = {
  confirmed_fields?: FieldValues;
  note?: string;
  override?: boolean;
};

export type ReasonPayload = { reason_code: string; note?: string };

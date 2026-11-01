/**
 * Types for the CS finance API (`/finance/cs/*`).
 * Mirrors platform-backend src/api/schemas/finance.py and src/domain/enums/finance.py.
 * Money fields are Decimals: the API serialises them as strings ("1234.50").
 */

export type Money = string | number;

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
};

export type CudResponse<T> = {
  status: boolean;
  error_message?: string | null;
  success_message?: string | null;
  result?: T | null;
};

// ---------------------------------------------------------------- enums
export const PAYABLE_STATUSES = ["pending", "approved", "paid", "on_hold"] as const;
export type PayableStatus = (typeof PAYABLE_STATUSES)[number];

export const PAYOUT_STATUSES = ["pending", "processing", "sent", "failed"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export const PAYOUT_PURPOSES = ["settlement", "fuel_advance"] as const;
export type PayoutPurpose = (typeof PAYOUT_PURPOSES)[number];

export const PAYOUT_METHODS = ["bank_transfer", "telebirr", "cbe_birr", "cash", "mock"] as const;
export type PayoutMethod = (typeof PAYOUT_METHODS)[number];

/** Methods a saved payout account can have (cash / mock need no account). */
export const ACCOUNT_METHODS = ["bank_transfer", "telebirr", "cbe_birr"] as const;
export type AccountMethod = (typeof ACCOUNT_METHODS)[number];

export const PAYOUT_PROVIDERS = ["manual", "bank_file", "telebirr", "cbe_birr", "mock"] as const;
export type PayoutProvider = (typeof PAYOUT_PROVIDERS)[number];

export const ACCOUNT_STATUSES = ["pending_verification", "verified", "disabled"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const FUEL_ADVANCE_STATUSES = ["requested", "approved", "rejected", "disbursed", "settled"] as const;
export type FuelAdvanceStatus = (typeof FUEL_ADVANCE_STATUSES)[number];

export const INVOICE_STATUSES = ["draft", "issued", "paid", "overdue"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const BILLING_CYCLES = ["per_ship", "monthly"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const INSURANCE_STATUSES = ["quoted", "active", "claimed", "cancelled"] as const;
export type InsuranceStatus = (typeof INSURANCE_STATUSES)[number];

export const BANK_BATCH_FORMATS = ["csv", "fixed_width"] as const;
export type BankBatchFormat = (typeof BANK_BATCH_FORMATS)[number];

// ---------------------------------------------------------------- payables
export type Payable = {
  id: number;
  organization_id: number;
  ship_item_id: number;
  ship_id: number;
  currency: string;
  gross_freight: Money;
  returning_fee: Money;
  gross_amount: Money;
  commission_rate: Money;
  commission_vat_rate: Money;
  commission_amount: Money;
  commission_vat: Money;
  commission_prepaid: boolean;
  commission_payment_id: number | null;
  commission_deducted: Money;
  fuel_advance_deducted: Money;
  claim_deducted: Money;
  net_amount: Money;
  status: PayableStatus;
  delivered_at: string;
  due_at: string;
  approved_at: string | null;
  hold_reason: string | null;
  sla_breached_at: string | null;
  paid_at: string | null;
  payout_id: number | null;
};

export type PayableFilters = {
  page: number;
  per_page: number;
  status?: PayableStatus;
  transporter_id?: number;
  ship_id?: number;
  due?: boolean;
  overdue?: boolean;
};

/** Claim (from /claims) — only the fields used to show holds / deductions on a payable. */
export type ClaimSummary = {
  id: number;
  claim_number: string;
  ship_id: number;
  ship_item_id: number | null;
  against_party: "transporter" | "insurer" | "platform";
  against_organization_id: number | null;
  claim_type: string;
  claimed_amount: Money;
  approved_amount: Money | null;
  currency: string;
  status: "draft" | "submitted" | "under_review" | "approved" | "rejected" | "settled";
  payable_id: number | null;
  payable_hold_applied: boolean;
  deduction_amount: Money | null;
  deduction_applied_at: string | null;
};

// ---------------------------------------------------------------- payouts
export type PayoutDestination = {
  account_holder_name?: string;
  bank_code?: string;
  account_number?: string;
  phone?: string;
  [key: string]: unknown;
};

export type Payout = {
  id: number;
  organization_id: number;
  reference: string | null;
  batch_reference: string | null;
  purpose: PayoutPurpose;
  amount: Money;
  currency: string;
  method: PayoutMethod;
  provider: string;
  provider_reference: string | null;
  destination: PayoutDestination | null;
  status: PayoutStatus;
  failure_reason: string | null;
  sent_at: string | null;
  failed_at: string | null;
  covered_payable_ids: number[] | null;
  fuel_advance_id: number | null;
  payout_account_id: number | null;
  destination_override_note: string | null;
  provider_status: string | null;
  processing_started_at: string | null;
  submit_attempts: number;
  last_status_check_at: string | null;
  bank_batch_id: number | null;
  created_at: string;
};

export type PayoutFilters = {
  page: number;
  per_page: number;
  status?: PayoutStatus;
  purpose?: PayoutPurpose;
  transporter_id?: number;
  batch_reference?: string;
};

/** Shared target fields of PayoutCreate / FuelAdvanceDisburse. */
export type PayoutTarget = {
  method?: PayoutMethod | null;
  provider?: string | null;
  payout_account_id?: number | null;
  destination?: PayoutDestination | null;
  destination_note?: string | null;
};

export type PayoutCreatePayload = PayoutTarget & { payable_ids: number[] };

// ---------------------------------------------------------------- bank batches
export type BankBatch = {
  id: number;
  batch_reference: string;
  file_format: BankBatchFormat;
  debit_bank: string | null;
  currency: string;
  payout_count: number;
  total_amount: Money;
  payout_ids: number[];
  generated_at: string;
  generated_by_user_id: number | null;
  file_sha256: string;
  download_count: number;
  last_downloaded_at: string | null;
};

export type BankBatchCreateResult = {
  batch: BankBatch;
  failed_payout_ids: number[];
};

// ---------------------------------------------------------------- payout accounts
export type PayoutAccount = {
  id: number;
  organization_id: number;
  method: PayoutMethod;
  bank_code: string | null;
  bank_name: string | null;
  account_number_masked: string | null;
  phone_masked: string | null;
  account_holder_name: string;
  is_default: boolean;
  status: AccountStatus;
  verified_at: string | null;
  disabled_at: string | null;
  disabled_reason: string | null;
  created_at: string;
};

export type PayoutAccountDetail = PayoutAccount & {
  account_number: string | null;
  phone: string | null;
  created_by_user_id: number | null;
  created_by_role: string | null;
  verified_by_user_id: number | null;
  verification_note: string | null;
};

export type PayoutAccountFilters = {
  page: number;
  per_page: number;
  status?: AccountStatus;
  transporter_id?: number;
  method?: AccountMethod;
};

export type PayoutAccountCreatePayload = {
  transporter_id: number;
  method: AccountMethod;
  account_holder_name: string;
  bank_code?: string | null;
  account_number?: string | null;
  phone?: string | null;
};

export type BankOption = { code: string; name: string };

// ---------------------------------------------------------------- fuel advances
export type FuelAdvance = {
  id: number;
  organization_id: number;
  ship_item_id: number;
  ship_id: number;
  currency: string;
  requested_amount: Money;
  approved_amount: Money | null;
  max_allowed: Money;
  status: FuelAdvanceStatus;
  reason: string | null;
  rejection_reason: string | null;
  reviewed_at: string | null;
  disbursement_method: PayoutMethod | null;
  payout_id: number | null;
  disbursed_at: string | null;
  payable_id: number | null;
  settled_at: string | null;
  created_at: string;
};

export type FuelAdvanceFilters = {
  page: number;
  per_page: number;
  status?: FuelAdvanceStatus;
  transporter_id?: number;
  ship_item_id?: number;
};

// ---------------------------------------------------------------- invoices / credit terms
export type InvoiceLine = {
  id: number;
  line_type: "freight" | "returning_fee" | "insurance";
  ship_id: number;
  ship_item_id: number | null;
  ship_insurance_id: number | null;
  description: string;
  amount: Money;
  vat: Money;
  total: Money;
};

export type Invoice = {
  id: number;
  organization_id: number;
  invoice_number: string | null;
  billing_cycle: BillingCycle;
  ship_id: number | null;
  period_start: string | null;
  period_end: string | null;
  currency: string;
  subtotal: Money;
  vat: Money;
  amount: Money;
  status: InvoiceStatus;
  credit_days: number;
  issued_at: string | null;
  due_date: string | null;
  paid_at: string | null;
  reference: string | null;
  created_at: string;
};

export type InvoiceDetail = Invoice & { lines: InvoiceLine[] };

export type InvoiceFilters = {
  page: number;
  per_page: number;
  status?: InvoiceStatus;
  shipper_id?: number;
  ship_id?: number;
};

export type CreditTerms = {
  shipper_id: number;
  credit_days: number;
  credit_limit: Money | null;
  billing_cycle: BillingCycle;
  outstanding: Money;
  available_credit: Money | null;
};

export type CreditTermsPayload = {
  credit_days: number;
  credit_limit: string | null;
  billing_cycle: BillingCycle;
  notes: string | null;
};

// ---------------------------------------------------------------- insurance
export type InsuranceProduct = {
  id: number;
  name: string;
  insurer_name: string;
  rate_percent: Money;
  min_premium: Money;
  max_declared_value: Money | null;
  currency: string;
  description: string | null;
  terms_url: string | null;
  active: boolean;
};

export type InsuranceProductPayload = {
  name: string;
  insurer_name: string;
  rate_percent: string;
  min_premium: string;
  max_declared_value: string | null;
  currency?: string;
  description: string | null;
  terms_url: string | null;
  active: boolean;
};

export type ShipInsurance = {
  id: number;
  organization_id: number;
  ship_id: number;
  product_id: number;
  declared_value: Money;
  rate_percent: Money;
  premium: Money;
  currency: string;
  status: InsuranceStatus;
  policy_number: string | null;
  activated_at: string | null;
  cancelled_at: string | null;
  created_at: string;
};

export type ShipInsuranceFilters = {
  page: number;
  per_page: number;
  status?: InsuranceStatus;
  ship_id?: number;
  shipper_id?: number;
};

// ---------------------------------------------------------------- reporting
export type PayoutSummaryRow = { method: string; status: string; count: number; amount: Money };

export type PayoutInFlightRow = {
  status: string;
  count: number;
  amount: Money;
  oldest_processing_since: string | null;
};

export type PayoutSummary = {
  day: string;
  timezone: string;
  created: PayoutSummaryRow[];
  sent: PayoutSummaryRow[];
  failed: PayoutSummaryRow[];
  in_flight_now: PayoutInFlightRow[];
  payables_past_sla: { count?: number; amount?: Money; [key: string]: unknown };
};

export type QuoteAcceptance = {
  id: number;
  organization_id: number;
  ship_id: number;
  quote_reference: string;
  accepted_by_user_id: number;
  accepted_at: string;
  ip_address: string | null;
  user_agent: string | null;
  document_hash: string;
  terms_version: string;
  accepted_ship_item_ids: number[];
  quoted_total: Money;
  accepted_total: Money;
};

// ---------------------------------------------------------------- organizations (for names / pickers)
export type OrgOption = { id: number; name: string | null; type: string };

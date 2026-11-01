import { apiRequest, apiRequestResponse } from "@/lib/api";
import type {
  BankBatch,
  BankBatchCreateResult,
  BankBatchFormat,
  BankOption,
  ClaimSummary,
  CreditTerms,
  CreditTermsPayload,
  CudResponse,
  FuelAdvance,
  FuelAdvanceFilters,
  InsuranceProduct,
  InsuranceProductPayload,
  InsuranceStatus,
  Invoice,
  InvoiceDetail,
  InvoiceFilters,
  OrgOption,
  Paginated,
  Payable,
  PayableFilters,
  Payout,
  PayoutAccount,
  PayoutAccountCreatePayload,
  PayoutAccountDetail,
  PayoutAccountFilters,
  PayoutCreatePayload,
  PayoutFilters,
  PayoutSummary,
  PayoutTarget,
  QuoteAcceptance,
  ShipInsurance,
  ShipInsuranceFilters,
} from "./types";

const BASE = "/finance/cs";

type QueryValue = string | number | boolean | null | undefined;

function qs(params: Record<string, QueryValue>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    sp.append(key, String(value));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

function post<T>(path: string, body?: unknown): Promise<CudResponse<T>> {
  return apiRequest<CudResponse<T>>(`${BASE}${path}`, {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
}

/** Drop empty optional fields so the backend applies its defaults. */
function cleanTarget<T extends PayoutTarget>(payload: T): T {
  const out = { ...payload };
  if (!out.method) delete out.method;
  if (!out.provider) delete out.provider;
  if (!out.payout_account_id) delete out.payout_account_id;
  if (!out.destination) {
    delete out.destination;
    delete out.destination_note;
  }
  return out;
}

// ---------------------------------------------------------------- payables
export const financeApi = {
  listPayables: (f: PayableFilters) =>
    apiRequest<Paginated<Payable>>(`${BASE}/payables${qs(f)}`),
  getPayable: (id: number) => apiRequest<Payable>(`${BASE}/payables/${id}`),
  approvePayable: (id: number) => post<Payable>(`/payables/${id}/approve`),
  holdPayable: (id: number, reason: string) => post<Payable>(`/payables/${id}/hold`, { reason }),
  releasePayable: (id: number) => post<Payable>(`/payables/${id}/release`),
  applyClaimDeductions: (id: number) => post<Payable>(`/payables/${id}/apply-claim-deductions`),

  /** Claims against the transporter on this ship (from the claims module; read-only here). */
  listShipClaims: (shipId: number) =>
    apiRequest<Paginated<ClaimSummary>>(
      `/claims${qs({ ship_id: shipId, against_party: "transporter", per_page: 100 })}`,
    ),

  // -------------------------------------------------------------- payouts
  createPayouts: (payload: PayoutCreatePayload) => post<Payout[]>(`/payouts`, cleanTarget(payload)),
  listPayouts: (f: PayoutFilters) => apiRequest<Paginated<Payout>>(`${BASE}/payouts${qs(f)}`),
  getPayout: (id: number) => apiRequest<Payout>(`${BASE}/payouts/${id}`),
  submitPayout: (id: number) => post<Payout>(`/payouts/${id}/submit`),
  markPayoutSent: (id: number, provider_reference: string) =>
    post<Payout>(`/payouts/${id}/mark-sent`, { provider_reference }),
  markPayoutFailed: (id: number, reason: string, confirm_not_paid: boolean) =>
    post<Payout>(`/payouts/${id}/mark-failed`, { reason, confirm_not_paid }),
  payoutSummary: (day?: string) => apiRequest<PayoutSummary>(`${BASE}/payout-summary${qs({ day })}`),

  // -------------------------------------------------------------- bank batches
  createBankBatch: (payout_ids: number[] | null, file_format: BankBatchFormat | null) =>
    post<BankBatchCreateResult>(`/payout-bank-batches`, {
      payout_ids: payout_ids && payout_ids.length ? payout_ids : null,
      file_format: file_format || null,
    }),
  listBankBatches: (page: number, per_page: number) =>
    apiRequest<Paginated<BankBatch>>(`${BASE}/payout-bank-batches${qs({ page, per_page })}`),
  getBankBatch: (id: number) => apiRequest<BankBatch>(`${BASE}/payout-bank-batches/${id}`),
  markBankBatchSent: (id: number, provider_reference: string, exclude_payout_ids: number[]) =>
    post<{ payout_ids: number[] }>(`/payout-bank-batches/${id}/mark-sent`, {
      provider_reference,
      exclude_payout_ids,
    }),

  // -------------------------------------------------------------- payout accounts
  listBanks: () => apiRequest<BankOption[]>(`${BASE}/payout-accounts/banks`),
  listPayoutAccounts: (f: PayoutAccountFilters) =>
    apiRequest<Paginated<PayoutAccount>>(`${BASE}/payout-accounts${qs(f)}`),
  getPayoutAccount: (id: number) => apiRequest<PayoutAccountDetail>(`${BASE}/payout-accounts/${id}`),
  createPayoutAccount: (payload: PayoutAccountCreatePayload) =>
    post<PayoutAccount>(`/payout-accounts`, payload),
  verifyPayoutAccount: (id: number, note: string | null) =>
    post<PayoutAccount>(`/payout-accounts/${id}/verify`, { note: note || null }),
  disablePayoutAccount: (id: number, reason: string | null) =>
    post<PayoutAccount>(`/payout-accounts/${id}/disable`, { reason: reason || null }),

  // -------------------------------------------------------------- fuel advances
  listFuelAdvances: (f: FuelAdvanceFilters) =>
    apiRequest<Paginated<FuelAdvance>>(`${BASE}/fuel-advances${qs(f)}`),
  approveFuelAdvance: (id: number, approved_amount: string | null) =>
    post<FuelAdvance>(`/fuel-advances/${id}/approve`, { approved_amount: approved_amount || null }),
  rejectFuelAdvance: (id: number, reason: string) =>
    post<FuelAdvance>(`/fuel-advances/${id}/reject`, { reason }),
  disburseFuelAdvance: (id: number, target: PayoutTarget) =>
    post<{ fuel_advance: FuelAdvance; payout: Payout }>(
      `/fuel-advances/${id}/disburse`,
      cleanTarget(target),
    ),

  // -------------------------------------------------------------- invoices + credit terms
  listInvoices: (f: InvoiceFilters) => apiRequest<Paginated<Invoice>>(`${BASE}/invoices${qs(f)}`),
  getInvoice: (id: number) => apiRequest<InvoiceDetail>(`${BASE}/invoices/${id}`),
  issueInvoice: (id: number) => post<Invoice>(`/invoices/${id}/issue`),
  markInvoicePaid: (id: number, reference: string, paid_at: string | null) =>
    post<Invoice>(`/invoices/${id}/mark-paid`, { reference, paid_at: paid_at || null }),
  getCreditTerms: (shipperId: number) => apiRequest<CreditTerms>(`${BASE}/credit-terms/${shipperId}`),
  saveCreditTerms: (shipperId: number, payload: CreditTermsPayload) =>
    apiRequest<CudResponse<CreditTerms>>(`${BASE}/credit-terms/${shipperId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  // -------------------------------------------------------------- insurance
  listInsuranceProducts: (active?: boolean) =>
    apiRequest<InsuranceProduct[]>(`${BASE}/insurance-products${qs({ active })}`),
  createInsuranceProduct: (payload: InsuranceProductPayload) =>
    post<InsuranceProduct>(`/insurance-products`, payload),
  updateInsuranceProduct: (id: number, payload: Partial<InsuranceProductPayload>) =>
    apiRequest<CudResponse<InsuranceProduct>>(`${BASE}/insurance-products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  listShipInsurances: (f: ShipInsuranceFilters) =>
    apiRequest<Paginated<ShipInsurance>>(`${BASE}/ship-insurances${qs(f)}`),
  updateShipInsurance: (id: number, payload: { policy_number?: string; status?: InsuranceStatus }) =>
    apiRequest<CudResponse<ShipInsurance>>(`${BASE}/ship-insurances/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  // -------------------------------------------------------------- quotes
  listQuoteAcceptances: (shipId: number) =>
    apiRequest<QuoteAcceptance[]>(`${BASE}/quote-acceptances${qs({ ship_id: shipId })}`),

  // -------------------------------------------------------------- organizations (names / pickers)
  listOrganizations: (type: "shipper" | "transporter", name?: string) =>
    apiRequest<Paginated<OrgOption>>(`/organization/${qs({ type, name, per_page: 100 })}`),
};

// ---------------------------------------------------------------- binary downloads
export type DownloadResult = {
  fileName: string;
  headers: Headers;
};

function fileNameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {
      /* fall through */
    }
  }
  const plain = /filename\s*=\s*("?)([^";]+)\1/i.exec(header);
  return plain?.[2]?.trim() || null;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, "_").trim() || "download";
}

/**
 * Authenticated binary download (PDF, bank batch file). Uses the shared fetch wrapper
 * (auth header, token refresh + retry, ApiError on failure) and returns the response
 * headers so callers can read e.g. X-Batch-Sha256 / X-Download-Count.
 */
export async function downloadAuthenticated(path: string, fallbackFileName: string): Promise<DownloadResult> {
  const response = await apiRequestResponse(path, { method: "GET", headers: { Accept: "*/*" } });
  const blob = await response.blob();
  const fileName = sanitizeFileName(
    fileNameFromDisposition(response.headers.get("content-disposition")) ?? fallbackFileName,
  );
  if (typeof window !== "undefined") {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
  return { fileName, headers: response.headers };
}

export const downloadInvoicePdf = (invoiceId: number, invoiceNumber?: string | null) =>
  downloadAuthenticated(`${BASE}/invoices/${invoiceId}/pdf`, `invoice_${invoiceNumber || invoiceId}.pdf`);

export type BankFileDownload = DownloadResult & { sha256: string | null; downloadCount: number | null };

export async function downloadBankBatchFile(batchId: number, batchReference: string): Promise<BankFileDownload> {
  const result = await downloadAuthenticated(`${BASE}/payout-bank-batches/${batchId}/file`, `${batchReference}.csv`);
  const count = result.headers.get("x-download-count");
  return {
    ...result,
    sha256: result.headers.get("x-batch-sha256"),
    downloadCount: count !== null && count !== "" ? Number(count) : null,
  };
}

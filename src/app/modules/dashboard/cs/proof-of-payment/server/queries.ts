import { apiFetchJson, authFetch, toApiError } from "@/lib/api";
import type {
  PopDocumentDetail,
  PopDocumentHistory,
  PopPaymentSummary,
  PopRequiredCheckResponse,
  PopSearchDocument,
  PopSearchResponse,
  PopStatusSummary,
} from "./types";

/** CS read-only proof-of-payment endpoints (see pop.md). */

type Query = Record<string, string | number | undefined | null>;

function withQuery(path: string, query: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function getShipItemCsDocuments(
  shipItemId: number,
  filters: { document_type?: string; status?: string; container_id?: number } = {},
): Promise<PopSearchDocument[]> {
  return apiFetchJson<PopSearchDocument[]>(
    withQuery(`/ship-item/${shipItemId}/documents/cs`, filters),
  );
}

export function searchPopDocuments(params: {
  search_term: string;
  document_type?: string;
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<PopSearchResponse> {
  return apiFetchJson<PopSearchResponse>(withQuery("/ship-item/documents/search", params));
}

export function getPopDocument(shipItemId: number, documentId: number): Promise<PopDocumentDetail> {
  return apiFetchJson<PopDocumentDetail>(`/ship-item/${shipItemId}/documents/${documentId}`);
}

export function getPopDocumentHistory(
  shipItemId: number,
  documentId: number,
): Promise<PopDocumentHistory> {
  return apiFetchJson<PopDocumentHistory>(
    `/ship-item/${shipItemId}/documents/${documentId}/history`,
  );
}

export function getPopPaymentSummary(shipItemId: number): Promise<PopPaymentSummary> {
  return apiFetchJson<PopPaymentSummary>(`/ship-item/${shipItemId}/payment-summary`);
}

export function getPopStatusSummary(
  shipItemId: number,
  documentType = "PROOF_OF_PAYMENT",
): Promise<PopStatusSummary> {
  return apiFetchJson<PopStatusSummary>(
    withQuery(`/ship-item/${shipItemId}/documents/status-summary`, { document_type: documentType }),
  );
}

export function getPopRequiredCheck(
  shipItemId: number,
  params: { document_types: string[]; allowed_statuses?: string[] },
): Promise<PopRequiredCheckResponse> {
  return apiFetchJson<PopRequiredCheckResponse>(
    withQuery(`/ship-item/${shipItemId}/documents/required-check`, {
      document_types: params.document_types.join(","),
      allowed_statuses: params.allowed_statuses?.join(","),
    }),
  );
}

export async function exportPopDocuments(params: {
  document_type?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  format?: "csv" | "json";
}): Promise<{ blob: Blob; filename: string }> {
  const format = params.format ?? "csv";
  const response = await authFetch(withQuery("/ship-item/documents/export", { ...params, format }));
  if (!response.ok) throw await toApiError(response);

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const filename = match
    ? decodeURIComponent(match[1])
    : `proof-of-payment-export.${format}`;

  if (format === "json") {
    const data: unknown = await response.json();
    return {
      blob: new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      filename,
    };
  }
  return { blob: await response.blob(), filename };
}

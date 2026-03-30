import { apiRequest, ApiError } from "@/lib/api";
import i18n from "@/lib/i18n";
import type {
  PopDocumentDetail,
  PopDocumentHistory,
  PopPaymentSummary,
  PopSearchDocument,
  PopStatusSummary,
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("access_token");
}

export interface GetShipItemCsDocumentsParams {
  document_type?: string;
  status?: string;
  container_id?: number;
}

type CsDocResponse = PopSearchDocument & {
  filename?: string;
  created_at?: string;
  presigned_url?: string;
};

type CsDocumentsApiResponse = CsDocResponse[] | { items?: CsDocResponse[] };

/**
 * GET /ship-item/{ship_item_id}/documents/cs
 * e.g. ?document_type=PROOF_OF_PAYMENT&status=PENDING
 */
export async function getShipItemCsDocuments(
  shipItemId: number,
  params?: GetShipItemCsDocumentsParams,
): Promise<PopSearchDocument[]> {
  const qs = new URLSearchParams();
  if (params?.document_type) qs.set("document_type", params.document_type);
  if (params?.status) qs.set("status", params.status);
  if (params?.container_id != null) {
    qs.set("container_id", String(params.container_id));
  }

  const query = qs.toString();
  const endpoint = `/ship-item/${shipItemId}/documents/cs${query ? `?${query}` : ""}`;

  const response = await apiRequest<CsDocumentsApiResponse>(endpoint, {
    method: "GET",
  });

  const raw: CsDocResponse[] = Array.isArray(response)
    ? response
    : response?.items ?? [];

  return raw.map((doc) => normalizeCsDocument(doc, shipItemId));
}

function normalizeCsDocument(
  doc: CsDocResponse,
  fallbackShipItemId: number,
): PopSearchDocument {
  const fileName =
    doc.file_name ||
    doc.filename ||
    (doc as { fileName?: string }).fileName ||
    "document";
  const uploadDate =
    doc.upload_date ||
    doc.created_at ||
    (doc as { updated_at?: string }).updated_at ||
    "";
  const filePath = doc.file_path || doc.presigned_url || "";

  return {
    id: doc.id,
    ship_item_id: doc.ship_item_id ?? fallbackShipItemId,
    document_type: doc.document_type ?? "",
    file_path: filePath,
    file_name: fileName,
    file_ext: doc.file_ext ?? "",
    status: doc.status ?? "",
    upload_date: uploadDate,
    uploader: doc.uploader ?? "",
    container_id: doc.container_id ?? null,
    deleted: Boolean(doc.deleted),
    ship_item: doc.ship_item,
  };
}

export async function getPopDocument(
  shipItemId: number,
  documentId: number,
): Promise<PopDocumentDetail> {
  return apiRequest<PopDocumentDetail>(
    `/ship-item/${shipItemId}/documents/${documentId}`,
    { method: "GET" },
  );
}

export async function getPopStatusSummary(
  shipItemId: number,
): Promise<PopStatusSummary> {
  return apiRequest<PopStatusSummary>(
    `/ship-item/${shipItemId}/documents/status-summary`,
    { method: "GET" },
  );
}

export async function getPopPaymentSummary(
  shipItemId: number,
): Promise<PopPaymentSummary> {
  return apiRequest<PopPaymentSummary>(
    `/ship-item/${shipItemId}/payment-summary`,
    { method: "GET" },
  );
}

export async function getPopDocumentHistory(
  shipItemId: number,
  documentId: number,
): Promise<PopDocumentHistory> {
  return apiRequest<PopDocumentHistory>(
    `/ship-item/${shipItemId}/documents/${documentId}/history`,
    { method: "GET" },
  );
}

export interface ExportPopDocumentsParams {
  document_type?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  format?: "csv" | "json";
}

export async function exportPopDocuments(
  params: ExportPopDocumentsParams,
): Promise<{ blob: Blob; filename: string }> {
  if (!API_BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not defined");
  }

  const qs = new URLSearchParams();
  if (params.document_type) qs.set("document_type", params.document_type);
  if (params.status) qs.set("status", params.status);
  if (params.date_from) qs.set("date_from", params.date_from);
  if (params.date_to) qs.set("date_to", params.date_to);
  qs.set("format", params.format ?? "csv");

  const token = getAccessToken();
  const headers: Record<string, string> = {
    "Accept-Language": i18n.language || "en",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(
    `${API_BASE_URL}/ship-item/documents/export?${qs.toString()}`,
    { method: "GET", headers, credentials: "include" },
  );

  if (!res.ok) {
    let message = "Export failed";
    try {
      const j = await res.json();
      message = j?.detail || j?.message || message;
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, message);
  }

  const format = params.format ?? "csv";
  const blob = await res.blob();
  const cd = res.headers.get("Content-Disposition");
  let filename =
    format === "csv" ? "documents_export.csv" : "documents_export.json";
  if (cd) {
    const m = /filename="?([^";]+)"?/i.exec(cd);
    if (m?.[1]) filename = m[1].trim();
  }

  return { blob, filename };
}

import { apiRequest, apiRequestResponse, ApiError } from "@/lib/api";
import type {
  ShipItemListResponse,
  ShipItemListParams,
  ShipListResponse,
  ShipListParams,
  SuggestedTransporter,
  SuggestedTransportersResponse,
  ShipmentDetail,
  ShipDocumentsResponse,
  ContainerResponse,
  ApiContainer,
  AssignmentRequest,
  AssignmentResponse,
  ShipItemUpdateRequest,
  ShipItemUpdateResponse,
  TransporterQuoteResponse,
  ShipItemDocument,
  ShipItemDetailForTracking,
  TrackForCsResponse,
  ShipTrackingByShipResponse,
  ShipItemDocumentsStatusSummary,
  ShipItemDocumentsRequiredCheck,
  CsDocumentSearchResponse,
  CsDocumentHistoryResponse,
  CsShipItemPaymentSummary,
  CsDocumentsExportJsonResponse,
} from "./types";
import { getMockShipItems } from "./mock-data";

// Set to true to use mock data, false to use real API
const USE_MOCK_DATA = false;

export async function getShipItems(
  params: ShipItemListParams = {},
): Promise<ShipItemListResponse> {
  // Use mock data for now
  if (USE_MOCK_DATA) {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));
    return getMockShipItems(params);
  }

  // Real API call (commented out until backend is ready)
  const queryParams = new URLSearchParams();

  if (params.page !== undefined) {
    queryParams.append("page", params.page.toString());
  }
  if (params.per_page !== undefined) {
    queryParams.append("per_page", params.per_page.toString());
  }
  if (params.ship_id !== undefined && params.ship_id !== null) {
    queryParams.append("ship_id", params.ship_id.toString());
  }
  if (params.transporter_id !== undefined && params.transporter_id !== null) {
    queryParams.append("transporter_id", params.transporter_id.toString());
  }
  if (params.status !== undefined && params.status !== null) {
    queryParams.append("status", params.status);
  }

  const queryString = queryParams.toString();
  // Construct endpoint
  // API_BASE_URL already includes /api/v1, so we only need the endpoint path
  const endpoint = queryString ? `/ship-item/?${queryString}` : `/ship-item/`;

  // Log the endpoint being called for debugging
  if (process.env.NODE_ENV === "development") {
    console.log("Fetching ship items from:", endpoint);
  }

  try {
    return await apiRequest<ShipItemListResponse>(endpoint);
  } catch (error) {
    // Log the full error for debugging
    console.error("Error fetching ship items:", {
      endpoint,
      fullUrl: `${
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
      }${endpoint}`,
      error,
      params,
    });
    throw error;
  }
}

export async function getShips(
  params: ShipListParams = {},
): Promise<ShipListResponse> {
  const queryParams = new URLSearchParams();

  if (params.page !== undefined) {
    queryParams.append("page", params.page.toString());
  }
  if (params.per_page !== undefined) {
    queryParams.append("per_page", params.per_page.toString());
  }
  if (params.search !== undefined && params.search !== "") {
    queryParams.append("search", params.search);
  }
  if (
    params.status !== undefined &&
    params.status !== null &&
    params.status !== "all"
  ) {
    queryParams.append("status", params.status);
  }
  if (
    params.origin !== undefined &&
    params.origin !== null &&
    params.origin !== "all"
  ) {
    queryParams.append("origin", params.origin);
  }
  if (
    params.destination !== undefined &&
    params.destination !== null &&
    params.destination !== "all"
  ) {
    queryParams.append("destination", params.destination);
  }

  const queryString = queryParams.toString();
  const endpoint = queryString ? `/cs/ship/?${queryString}` : `/cs/ship/`;

  // Log the endpoint being called for debugging
  if (process.env.NODE_ENV === "development") {
    console.log("Fetching ships from:", endpoint);
  }

  try {
    return await apiRequest<ShipListResponse>(endpoint);
  } catch (error) {
    console.error("Error fetching ships:", {
      endpoint,
      fullUrl: `${
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
      }${endpoint}`,
      error,
      params,
    });
    throw error;
  }
}

export async function getShipById(
  id: string | number,
): Promise<ShipmentDetail> {
  const endpoint = `/cs/ship/${id}`;

  try {
    const response = await apiRequest<ShipmentDetail>(endpoint);

    if (
      response &&
      typeof response === "object" &&
      "data" in response &&
      "status" in response
    ) {
      return (response as { data: ShipmentDetail }).data;
    }
    return response;
  } catch (error) {
    console.error("Error fetching ship details:", {
      endpoint,
      fullUrl: `${
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
      }${endpoint}`,
      error,
      id,
    });
    throw error;
  }
}

/**
 * Get all documents for a ship (CS read-only)
 * GET /cs/{ship_id}/documents
 */
export async function getShipDocuments(
  shipId: string | number,
): Promise<ShipDocumentsResponse> {
  const endpoint = `/cs/${shipId}/documents`;

  try {
    return await apiRequest<ShipDocumentsResponse>(endpoint);
  } catch (error) {
    console.error("Error fetching ship documents:", {
      endpoint,
      fullUrl: `${
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
      }${endpoint}`,
      error,
      shipId,
    });
    throw error;
  }
}

export async function getSuggestedTransporters(
  shipId: string | number,
): Promise<SuggestedTransporter[]> {
  const endpoint = `/cs/ship/${shipId}/suggested`;

  try {
    const response = await apiRequest<SuggestedTransportersResponse>(endpoint);
    return response.items || [];
  } catch (error) {
    console.error("Error fetching suggested transporters:", {
      endpoint,
      fullUrl: `${
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
      }${endpoint}`,
      error,
      shipId,
    });
    throw error;
  }
}

export async function getShipContainers(
  shipId: string | number,
  params: {
    page?: number;
    per_page?: number;
    assigned_on_ship_item?: boolean;
  } = {},
): Promise<ContainerResponse | ApiContainer[]> {
  const queryParams = new URLSearchParams();

  if (params.page !== undefined) {
    queryParams.append("page", params.page.toString());
  }
  if (params.per_page !== undefined) {
    queryParams.append("per_page", params.per_page.toString());
  }
  if (params.assigned_on_ship_item !== undefined) {
    queryParams.append(
      "assigned_on_ship_item",
      params.assigned_on_ship_item ? "True" : "False",
    );
  }

  const queryString = queryParams.toString();
  const endpoint = `/cs/ship/${shipId}/containers${queryString ? `?${queryString}` : ""}`;

  try {
    const response = await apiRequest<ContainerResponse>(endpoint);
    // Response shape: { status, message, total, page, per_page, pages, items }
    if (response && typeof response === "object") {
      if (
        "data" in response &&
        Array.isArray((response as { data: unknown[] }).data)
      ) {
        return (response as { data: ApiContainer[] }).data;
      }
      if (
        "items" in response &&
        Array.isArray((response as { items: unknown[] }).items)
      ) {
        return (response as { items: ApiContainer[] }).items;
      }
    }
    return response;
  } catch (error) {
    console.error("Error fetching ship containers:", {
      endpoint,
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}${endpoint}`,
      error,
      shipId,
      params,
    });
    throw error;
  }
}

export async function assignTransporter(
  data: AssignmentRequest,
): Promise<AssignmentResponse> {
  const endpoint = `/ship-item/`;

  try {
    return await apiRequest<AssignmentResponse>(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("Error assigning transporter:", {
      endpoint,
      fullUrl: `${
        process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
      }${endpoint}`,
      error,
      data,
    });
    throw error;
  }
}

export async function updateShipItem(
  shipItemId: number,
  data: ShipItemUpdateRequest,
): Promise<ShipItemUpdateResponse> {
  const endpoint = `/ship-item/${shipItemId}`;

  try {
    return await apiRequest<ShipItemUpdateResponse>(endpoint, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("Error updating ship item:", {
      endpoint,
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}${endpoint}`,
      error,
      shipItemId,
      data,
    });
    throw error;
  }
}

export async function deleteShipItem(shipItemId: number): Promise<void> {
  const endpoint = `/ship-item/${shipItemId}`;

  try {
    await apiRequest<void>(endpoint, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Error deleting ship item:", {
      endpoint,
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}${endpoint}`,
      error,
      shipItemId,
    });
    throw error;
  }
}

/**
 * Get transporter quotes for a ship from /cs/ship/{id}/price-qoute endpoint
 */
export async function getTransporterQuotes(
  shipId: string | number,
): Promise<TransporterQuoteResponse> {
  const endpoint = `/cs/ship/${shipId}/price-qoute`;

  try {
    return await apiRequest<TransporterQuoteResponse>(endpoint);
  } catch (error) {
    console.error("Error fetching transporter quotes:", {
      endpoint,
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}${endpoint}`,
      error,
      shipId,
    });
    throw error;
  }
}

/**
 * Confirm ship price
 * POST /cs/ship/{ship_id}/confirm-price
 */
export async function confirmShipPrice(
  shipId: string | number,
): Promise<{ status: boolean; message: string }> {
  const endpoint = `/cs/ship/${shipId}/confirm-price`;

  try {
    return await apiRequest<{ status: boolean; message: string }>(endpoint, {
      method: "POST",
    });
  } catch (error) {
    console.error("Error confirming ship price:", {
      endpoint,
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}${endpoint}`,
      error,
      shipId,
    });
    throw error;
  }
}

/**
 * Get latest truck location for CS tracking
 * GET /cs/track-for-cs/{ship_item_id}
 */
export async function getTrackForCs(
  shipItemId: number,
): Promise<TrackForCsResponse> {
  const endpoint = `/cs/track-for-cs/${shipItemId}`;
  try {
    return await apiRequest<TrackForCsResponse>(endpoint);
  } catch (error) {
    const isNotTrackable =
      error instanceof ApiError &&
      error.status === 400 &&
      (error.data as { code?: string } | undefined)?.code ===
        "SHIP_ITEM_NOT_TRACKABLE";
    if (!isNotTrackable) {
      const message =
        error instanceof ApiError
          ? `[${error.status}] ${error.message}`
          : error instanceof Error
            ? error.message
            : String(error);
      console.error(
        "Error fetching track-for-cs:",
        message,
        "| endpoint:",
        endpoint,
        "| shipItemId:",
        shipItemId,
      );
    }
    throw error;
  }
}

/**
 * Get tracking data for all trucks assigned to a ship.
 * GET /cs/track-for-cs/{ship_id}
 */
export async function getTrackForCsByShipId(
  shipId: number,
): Promise<ShipTrackingByShipResponse> {
  const endpoint = `/cs/track-for-cs/${shipId}`;
  try {
    return await apiRequest<ShipTrackingByShipResponse>(endpoint);
  } catch (error) {
    console.error("Error fetching ship tracking:", {
      endpoint,
      shipId,
      error,
    });
    throw error;
  }
}

/**
 * Get ship item detail for CS tracking
 * GET /ship-item/detail-for-tracking/{id}
 */
export async function getShipItemDetailForTracking(
  shipItemId: number,
): Promise<ShipItemDetailForTracking> {
  const endpoint = `/ship-item/detail-for-tracking/${shipItemId}`;
  try {
    return await apiRequest<ShipItemDetailForTracking>(endpoint);
  } catch (error) {
    console.error("Error fetching ship item tracking detail:", {
      endpoint,
      shipItemId,
      error,
    });
    throw error;
  }
}

/**
 * Get rejected ship items for a specific ship
 * GET /ship-item/rejected-items?page=&per_page=&ship_id=
 */
export async function getRejectedShipItems(
  params: ShipItemListParams = {},
): Promise<ShipItemListResponse> {
  const queryParams = new URLSearchParams();

  if (params.page !== undefined) {
    queryParams.append("page", params.page.toString());
  }
  if (params.per_page !== undefined) {
    queryParams.append("per_page", params.per_page.toString());
  }
  if (params.ship_id !== undefined && params.ship_id !== null) {
    queryParams.append("ship_id", params.ship_id.toString());
  }

  const queryString = queryParams.toString();
  const endpoint = queryString
    ? `/ship-item/rejected-items?${queryString}`
    : `/ship-item/rejected-items`;

  try {
    return await apiRequest<ShipItemListResponse>(endpoint);
  } catch (error) {
    console.error("Error fetching rejected ship items:", {
      endpoint,
      error,
      params,
    });
    throw error;
  }
}

export type GetShipItemDocumentsCsParams = {
  container_id?: number;
  document_type?: string;
  status?: string;
};

/** Accept raw array or common wrapper shapes from the API */
export function normalizeShipItemDocumentsListResponse(
  response: unknown,
): ShipItemDocument[] {
  if (response == null) return [];
  if (Array.isArray(response)) {
    return response as ShipItemDocument[];
  }
  if (typeof response === "object") {
    const o = response as Record<string, unknown>;
    for (const key of [
      "items",
      "documents",
      "data",
      "results",
      "result",
    ] as const) {
      const v = o[key];
      if (Array.isArray(v)) {
        return v as ShipItemDocument[];
      }
    }
  }
  if (process.env.NODE_ENV === "development") {
    console.warn(
      "[getShipItemDocuments] Unexpected response shape; expected array or { items|documents|data|results|result: [] }",
      response,
    );
  }
  return [];
}

/** Backend uses lowercase enums, e.g. proof_of_payment, approved */
function normalizeCsQueryDocumentType(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeCsQueryStatus(value: string): string {
  return value.trim().toLowerCase();
}

function buildShipItemDocumentsCsQuery(params?: GetShipItemDocumentsCsParams) {
  const queryParams = new URLSearchParams();
  if (params?.container_id != null) {
    queryParams.append("container_id", String(params.container_id));
  }
  if (params?.document_type) {
    queryParams.append(
      "document_type",
      normalizeCsQueryDocumentType(params.document_type),
    );
  }
  if (params?.status) {
    queryParams.append("status", normalizeCsQueryStatus(params.status));
  }
  const q = queryParams.toString();
  return q ? `?${q}` : "";
}

/**
 * Get documents for a ship item (CS read-only)
 * GET /ship-item/{ship_item_id}/documents/cs
 */
export async function getShipItemDocuments(
  shipItemId: number,
  params?: GetShipItemDocumentsCsParams,
): Promise<ShipItemDocument[]> {
  const endpoint = `/ship-item/${shipItemId}/documents/cs${buildShipItemDocumentsCsQuery(params)}`;

  try {
    const response = await apiRequest<unknown>(endpoint);

    if (process.env.NODE_ENV === "development") {
      console.log(`[DEBUG] Documents for Ship Item ${shipItemId}:`, response);
    }

    return normalizeShipItemDocumentsListResponse(response);
  } catch (error) {
    console.error("Error fetching ship item documents:", {
      endpoint,
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"}${endpoint}`,
      error,
      shipItemId,
    });
    throw error;
  }
}

/**
 * GET /ship-item/{ship_item_id}/documents/{document_id}
 */
export async function getShipItemDocument(
  shipItemId: number,
  documentId: number,
): Promise<ShipItemDocument> {
  const endpoint = `/ship-item/${shipItemId}/documents/${documentId}`;
  return apiRequest<ShipItemDocument>(endpoint);
}

/**
 * GET /ship-item/{ship_item_id}/documents/status-summary
 */
export async function getShipItemDocumentsStatusSummary(
  shipItemId: number,
): Promise<ShipItemDocumentsStatusSummary> {
  const endpoint = `/ship-item/${shipItemId}/documents/status-summary`;
  return apiRequest<ShipItemDocumentsStatusSummary>(endpoint);
}

/**
 * GET /ship-item/{ship_item_id}/documents/required-check
 */
export async function getShipItemDocumentsRequiredCheck(
  shipItemId: number,
  params: { document_types: string; allowed_statuses?: string },
): Promise<ShipItemDocumentsRequiredCheck> {
  const queryParams = new URLSearchParams();
  const typesCsv = params.document_types
    .split(",")
    .map((s) => normalizeCsQueryDocumentType(s))
    .filter(Boolean)
    .join(",");
  queryParams.append("document_types", typesCsv);
  if (params.allowed_statuses) {
    const statusesCsv = params.allowed_statuses
      .split(",")
      .map((s) => normalizeCsQueryStatus(s))
      .filter(Boolean)
      .join(",");
    queryParams.append("allowed_statuses", statusesCsv);
  }
  const endpoint = `/ship-item/${shipItemId}/documents/required-check?${queryParams.toString()}`;
  return apiRequest<ShipItemDocumentsRequiredCheck>(endpoint);
}

export type CsDocumentSearchParams = {
  search_term: string;
  document_type?: string;
  status?: string;
  limit?: number;
  offset?: number;
};

function normalizeCsDocumentSearchResponse(
  raw: unknown,
  params: CsDocumentSearchParams,
): CsDocumentSearchResponse {
  const limit = params.limit ?? 50;
  const offset = params.offset ?? 0;
  if (Array.isArray(raw)) {
    return {
      documents: raw as CsDocumentSearchResponse["documents"],
      total: raw.length,
      limit,
      offset,
    };
  }
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    const docsRaw = o.documents ?? o.items ?? o.data ?? o.results;
    const documents = Array.isArray(docsRaw)
      ? (docsRaw as CsDocumentSearchResponse["documents"])
      : [];
    const total = typeof o.total === "number" ? o.total : documents.length;
    return {
      documents,
      total,
      limit: typeof o.limit === "number" ? o.limit : limit,
      offset: typeof o.offset === "number" ? o.offset : offset,
    };
  }
  return { documents: [], total: 0, limit, offset };
}

/**
 * GET /ship-item/documents/search
 */
export async function searchShipItemDocuments(
  params: CsDocumentSearchParams,
): Promise<CsDocumentSearchResponse> {
  const queryParams = new URLSearchParams();
  queryParams.append("search_term", params.search_term);
  if (params.document_type) {
    queryParams.append(
      "document_type",
      normalizeCsQueryDocumentType(params.document_type),
    );
  }
  if (params.status) {
    queryParams.append("status", normalizeCsQueryStatus(params.status));
  }
  if (params.limit != null) {
    queryParams.append("limit", String(params.limit));
  }
  if (params.offset != null) {
    queryParams.append("offset", String(params.offset));
  }
  const endpoint = `/ship-item/documents/search?${queryParams.toString()}`;
  const raw = await apiRequest<unknown>(endpoint);
  return normalizeCsDocumentSearchResponse(raw, params);
}

/**
 * GET /ship-item/{ship_item_id}/documents/{document_id}/history
 */
export async function getShipItemDocumentHistory(
  shipItemId: number,
  documentId: number,
): Promise<CsDocumentHistoryResponse> {
  const endpoint = `/ship-item/${shipItemId}/documents/${documentId}/history`;
  return apiRequest<CsDocumentHistoryResponse>(endpoint);
}

export type CsDocumentsExportParams = {
  document_type?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  format?: "csv" | "json";
};

/**
 * GET /ship-item/documents/export — CSV returns a Blob; JSON returns parsed body.
 */
export async function exportShipItemDocumentsReport(
  params: CsDocumentsExportParams,
): Promise<Blob | CsDocumentsExportJsonResponse> {
  const queryParams = new URLSearchParams();
  if (params.document_type) {
    queryParams.append(
      "document_type",
      normalizeCsQueryDocumentType(params.document_type),
    );
  }
  if (params.status) {
    queryParams.append("status", normalizeCsQueryStatus(params.status));
  }
  if (params.date_from) {
    queryParams.append("date_from", params.date_from);
  }
  if (params.date_to) {
    queryParams.append("date_to", params.date_to);
  }
  const format = params.format ?? "csv";
  queryParams.append("format", format);
  const endpoint = `/ship-item/documents/export?${queryParams.toString()}`;

  if (format === "json") {
    return apiRequest<CsDocumentsExportJsonResponse>(endpoint);
  }

  const response = await apiRequestResponse(endpoint);
  return response.blob();
}

/**
 * GET /ship-item/{ship_item_id}/payment-summary
 */
export async function getShipItemPaymentSummary(
  shipItemId: number,
): Promise<CsShipItemPaymentSummary> {
  const endpoint = `/ship-item/${shipItemId}/payment-summary`;
  return apiRequest<CsShipItemPaymentSummary>(endpoint);
}

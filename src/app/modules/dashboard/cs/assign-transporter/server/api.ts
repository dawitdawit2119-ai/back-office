import { apiRequest } from "@/lib/api";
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
  ShipItemDocumentsResponse,
} from "./types";
import { getMockShipItems } from "./mock-data";

// Set to true to use mock data, false to use real API
const USE_MOCK_DATA = false;

/**
 * Get list of ship items with optional filters
 * Currently using mock data for UI development
 */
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
  const endpoint = queryString ? `/ship-item?${queryString}` : `/ship-item`;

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
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
        }${endpoint}`,
      error,
      params,
    });
    throw error;
  }
}

/**
 * Get list of ships from /cs/ship endpoint
 */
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
  const endpoint = queryString ? `/cs/ship?${queryString}` : `/cs/ship`;

  // Log the endpoint being called for debugging
  if (process.env.NODE_ENV === "development") {
    console.log("Fetching ships from:", endpoint);
  }

  try {
    return await apiRequest<ShipListResponse>(endpoint);
  } catch (error) {
    console.error("Error fetching ships:", {
      endpoint,
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
        }${endpoint}`,
      error,
      params,
    });
    throw error;
  }
}

/**
 * Get ship details by ID from /cs/ship/{id} endpoint
 */
export async function getShipById(
  id: string | number,
): Promise<ShipmentDetail> {
  const endpoint = `/cs/ship/${id}`;

  try {
    const response = await apiRequest<ShipmentDetail>(endpoint);
    // The API returns the object directly based on the user request example
    // But checking if it's wrapped in a response object safely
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
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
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

/**
 * Get suggested transporters for a ship from /cs/ship/{id}/suggested endpoint
 */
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
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
        }${endpoint}`,
      error,
      shipId,
    });
    throw error;
  }
}

/**
 * Get ship containers from GET /cs/ship/{ship_id}/containers
 * Supports pagination and assigned_on_ship_item filter
 */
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

/**
 * Assign transporter to ship items
 * POST /ship-item/
 */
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
      fullUrl: `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
        }${endpoint}`,
      error,
      data,
    });
    throw error;
  }
}

/**
 * Update a ship item
 * PATCH /ship-item/{ship_item_id}
 */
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

/**
 * Delete a ship item
 * DELETE /api/v1/ship-item/{ship_item_id}
 * Success: 204 No Content. Validation error: 422 with detail[].
 */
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
 * Get documents for a ship item
 * GET /ship-item/{ship_item_id}/documents/cs
 */
export async function getShipItemDocuments(
  shipItemId: number,
): Promise<ShipItemDocument[]> {
  const endpoint = `/ship-item/${shipItemId}/documents/cs`;

  try {
    const response = await apiRequest<ShipItemDocument[] | ShipItemDocumentsResponse>(endpoint);

    // Log for debugging as requested
    if (process.env.NODE_ENV === "development") {
      console.log(`[DEBUG] Documents for Ship Item ${shipItemId}:`, response);
    }

    // Handle both direct array response and object-with-items response
    if (Array.isArray(response)) {
      return response;
    }
    return response?.items || [];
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

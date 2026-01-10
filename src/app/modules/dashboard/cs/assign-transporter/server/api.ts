import { apiRequest } from "@/lib/api";
import type { ShipItemListResponse, ShipItemListParams } from "./types";
import { getMockShipItems } from "./mock-data";

// Set to true to use mock data, false to use real API
const USE_MOCK_DATA = true;

/**
 * Get list of ship items with optional filters
 * Currently using mock data for UI development
 */
export async function getShipItems(
  params: ShipItemListParams = {}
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
  const endpoint = queryString 
    ? `/ship-item?${queryString}`
    : `/ship-item`;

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


import type { ShipItem, ShipItemListResponse } from "./types";

/**
 * Mock ship items data for UI development
 */
const MOCK_SHIP_ITEMS: ShipItem[] = [
  {
    id: 1,
    ship_id: 101,
    truck_id: null,
    driver_id: null,
    transporter_id: null,
    containers: ["CONT-001", "CONT-002", "CONT-003"],
    computed_price: 0,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-15T08:00:00Z",
    updated_at: "2024-01-15T08:00:00Z",
    status: "price_requested",
  },
  {
    id: 2,
    ship_id: 102,
    truck_id: null,
    driver_id: null,
    transporter_id: null,
    containers: ["CONT-004", "CONT-005"],
    computed_price: 0,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-16T09:30:00Z",
    updated_at: "2024-01-16T09:30:00Z",
    status: "price_requested",
  },
  {
    id: 3,
    ship_id: 103,
    truck_id: null,
    driver_id: null,
    transporter_id: null,
    containers: ["CONT-006", "CONT-007", "CONT-008", "CONT-009"],
    computed_price: 0,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-17T10:15:00Z",
    updated_at: "2024-01-17T10:15:00Z",
    status: "price_requested",
  },
  {
    id: 4,
    ship_id: 104,
    truck_id: 201,
    driver_id: 301,
    transporter_id: 401,
    containers: ["CONT-010", "CONT-011"],
    computed_price: 15000,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-10T07:00:00Z",
    updated_at: "2024-01-18T14:20:00Z",
    status: "assigned",
  },
  {
    id: 5,
    ship_id: 105,
    truck_id: null,
    driver_id: null,
    transporter_id: null,
    containers: ["CONT-012", "CONT-013", "CONT-014", "CONT-015", "CONT-016"],
    computed_price: 0,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-18T11:00:00Z",
    updated_at: "2024-01-18T11:00:00Z",
    status: "price_requested",
  },
  {
    id: 6,
    ship_id: 106,
    truck_id: null,
    driver_id: null,
    transporter_id: null,
    containers: ["CONT-017"],
    computed_price: 8500,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-12T06:30:00Z",
    updated_at: "2024-01-19T09:45:00Z",
    status: "priced",
  },
  {
    id: 7,
    ship_id: 107,
    truck_id: null,
    driver_id: null,
    transporter_id: null,
    containers: ["CONT-018", "CONT-019", "CONT-020"],
    computed_price: 0,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-19T12:00:00Z",
    updated_at: "2024-01-19T12:00:00Z",
    status: "price_requested",
  },
  {
    id: 8,
    ship_id: 108,
    truck_id: 202,
    driver_id: 302,
    transporter_id: 402,
    containers: ["CONT-021", "CONT-022", "CONT-023", "CONT-024"],
    computed_price: 22000,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-08T05:00:00Z",
    updated_at: "2024-01-20T16:30:00Z",
    status: "assigned",
  },
  {
    id: 9,
    ship_id: 109,
    truck_id: null,
    driver_id: null,
    transporter_id: null,
    containers: ["CONT-025", "CONT-026"],
    computed_price: 0,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-20T08:00:00Z",
    updated_at: "2024-01-20T08:00:00Z",
    status: "price_requested",
  },
  {
    id: 10,
    ship_id: 110,
    truck_id: null,
    driver_id: null,
    transporter_id: null,
    containers: ["CONT-027", "CONT-028", "CONT-029", "CONT-030", "CONT-031", "CONT-032"],
    computed_price: 0,
    currency: "USD",
    deleted: false,
    created_at: "2024-01-21T10:00:00Z",
    updated_at: "2024-01-21T10:00:00Z",
    status: "price_requested",
  },
];

/**
 * Mock ship data with origin and destination
 */
const MOCK_SHIP_DATA: Record<number, { origin: string; destination: string; departureDate: string; arrivalDate: string }> = {
  101: { origin: "Addis Ababa", destination: "Djibouti", departureDate: "2024-01-20T08:00:00Z", arrivalDate: "2024-01-22T14:00:00Z" },
  102: { origin: "Addis Ababa", destination: "Mombasa", departureDate: "2024-01-21T09:30:00Z", arrivalDate: "2024-01-24T10:00:00Z" },
  103: { origin: "Addis Ababa", destination: "Djibouti", departureDate: "2024-01-22T10:15:00Z", arrivalDate: "2024-01-24T16:00:00Z" },
  104: { origin: "Addis Ababa", destination: "Mombasa", departureDate: "2024-01-15T07:00:00Z", arrivalDate: "2024-01-18T12:00:00Z" },
  105: { origin: "Addis Ababa", destination: "Djibouti", departureDate: "2024-01-23T11:00:00Z", arrivalDate: "2024-01-25T15:00:00Z" },
  106: { origin: "Addis Ababa", destination: "Mombasa", departureDate: "2024-01-17T06:30:00Z", arrivalDate: "2024-01-20T11:00:00Z" },
  107: { origin: "Addis Ababa", destination: "Djibouti", departureDate: "2024-01-24T12:00:00Z", arrivalDate: "2024-01-26T18:00:00Z" },
  108: { origin: "Addis Ababa", destination: "Mombasa", departureDate: "2024-01-13T05:00:00Z", arrivalDate: "2024-01-16T09:00:00Z" },
  109: { origin: "Addis Ababa", destination: "Djibouti", departureDate: "2024-01-25T08:00:00Z", arrivalDate: "2024-01-27T13:00:00Z" },
  110: { origin: "Addis Ababa", destination: "Mombasa", departureDate: "2024-01-26T10:00:00Z", arrivalDate: "2024-01-29T14:00:00Z" },
};

/**
 * Get mock ship items with filtering and pagination
 */
export function getMockShipItems(params: {
  page?: number;
  per_page?: number;
  ship_id?: number | null;
  transporter_id?: number | null;
  status?: string | null;
}): ShipItemListResponse {
  const page = params.page || 1;
  const perPage = params.per_page || 20;

  // Filter items
  let filtered = [...MOCK_SHIP_ITEMS];

  if (params.ship_id !== undefined && params.ship_id !== null) {
    filtered = filtered.filter((item) => item.ship_id === params.ship_id);
  }

  if (params.transporter_id !== undefined && params.transporter_id !== null) {
    filtered = filtered.filter(
      (item) => item.transporter_id === params.transporter_id
    );
  }

  if (params.status !== undefined && params.status !== null) {
    filtered = filtered.filter((item) => item.status === params.status);
  }

  // Paginate
  const total = filtered.length;
  const pages = Math.ceil(total / perPage);
  const startIndex = (page - 1) * perPage;
  const endIndex = startIndex + perPage;
  const paginatedItems = filtered.slice(startIndex, endIndex);

  return {
    status: true,
    message: "Mock data retrieved successfully",
    total,
    page,
    per_page: perPage,
    pages,
    items: paginatedItems,
  };
}

/**
 * Get mock ship data (origin, destination, dates)
 */
export function getMockShipData(shipId: number) {
  return MOCK_SHIP_DATA[shipId] || {
    origin: "Addis Ababa",
    destination: "Unknown",
    departureDate: new Date().toISOString(),
    arrivalDate: new Date().toISOString(),
  };
}


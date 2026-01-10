export interface ShipItem {
  id: number;
  ship_id: number;
  truck_id: number | null;
  driver_id: number | null;
  transporter_id: number | null;
  containers: unknown[];
  computed_price: number;
  currency: string;
  deleted: boolean;
  created_at: string;
  updated_at: string;
  status: string; // "price_requested" | "priced" | "assigned" | "in_transit"
}

export interface ShipItemListResponse {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: ShipItem[];
}

export interface ShipItemListParams {
  page?: number;
  per_page?: number;
  ship_id?: number | null;
  transporter_id?: number | null;
  status?: string | null;
}


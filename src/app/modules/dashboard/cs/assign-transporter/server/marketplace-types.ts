/** Types for the marketplace endpoints used in the CS shipment detail. */

export type Money = string | number;

// ---------------------------------------------------------------- estimate
export type EstimateConfidence = "contract" | "high" | "medium" | "low" | "none";

export interface EstimateLoad {
  load_number: number;
  container_size: string;
  container_count: number;
  container_ids: number[];
  weight_kg?: number | null;
  is_returning: boolean;
  price_source?: string | null;
  quote_data_points: number;
  history_data_points: number;
  market_median?: Money | null;
  history_median?: Money | null;
  low?: Money | null;
  high?: Money | null;
  suggested?: Money | null;
  returning_fee?: Money | null;
  contract_rate_id?: number | null;
}

/** GET /cs/pricing/estimate/ship/{ship_id} */
export interface PriceEstimate {
  origin: string;
  destination: string;
  currency: string;
  truck_loads: number;
  container_count: number;
  price_low?: Money | null;
  price_high?: Money | null;
  suggested_price?: Money | null;
  returning_fee_total: Money;
  fuel_surcharge_pct: Money;
  confidence: EstimateConfidence;
  data_points?: number | null;
  contract_rate_id?: number | null;
  history_days: number;
  loads: EstimateLoad[];
  note?: string | null;
}

// ---------------------------------------------------------------- load offers
export type LoadOfferStatus =
  | "offered"
  | "accepted"
  | "declined"
  | "expired"
  | "cancelled";
export type LoadOfferPriceSource = "quote" | "contract";

export interface AutoOfferRequest {
  top_n?: number;
  ttl_minutes?: number;
}

export interface AutoOfferOffer {
  offer_id: number;
  transporter_id: number;
  transporter_name?: string | null;
  rank: number;
  score?: Money | null;
  offered_price: Money;
  returning_price?: Money | null;
  price_source: LoadOfferPriceSource;
  expires_at: string;
}

export interface AutoOfferResult {
  ship_id: number;
  offers_created: number;
  offer_groups: {
    group_key: string;
    container_ids: number[];
    offers: AutoOfferOffer[];
  }[];
  unmatched_loads: { container_ids: number[]; reason: string }[];
}

export interface AutoOfferResponse {
  status: boolean;
  success_message?: string | null;
  error_message?: string | null;
  result: AutoOfferResult;
}

export interface OfferContainer {
  id: number;
  container_number: string;
  container_size: string;
  gross_weight: number;
  is_returning: boolean;
}

export interface LoadOffer {
  id: number;
  ship_id: number;
  transporter_id: number;
  transporter_name?: string | null;
  group_key: string;
  round: number;
  rank: number;
  score?: Money | null;
  offered_price: Money;
  returning_price?: Money | null;
  total_price?: Money | null;
  currency: string;
  price_source: LoadOfferPriceSource;
  status: LoadOfferStatus;
  expires_at: string;
  responded_at?: string | null;
  ship_item_id?: number | null;
  decline_reason?: string | null;
  ranking_details?: Record<string, unknown> | null;
  containers: OfferContainer[];
  created_at: string;
}

/** GET /cs/ship/{ship_id}/load-offers */
export interface ShipLoadOffersResponse {
  ship_id: number;
  all_containers_covered: boolean;
  items: LoadOffer[];
}

export interface GenericCudResponse<T = unknown> {
  status: boolean;
  success_message?: string | null;
  error_message?: string | null;
  result?: T | null;
}

// ---------------------------------------------------------------- tracking
export type MilestoneType =
  | "entered"
  | "exited"
  | "picked_up"
  | "delivered"
  | "customs_cleared"
  | "customs_hold"
  | "gate_out"
  | "manual";

export const MANUAL_MILESTONE_TYPES: MilestoneType[] = [
  "customs_cleared",
  "customs_hold",
  "gate_out",
  "manual",
];

export interface Milestone {
  id: number;
  ship_id: number;
  ship_item_id: number;
  truck_id?: number | null;
  geofence_id?: number | null;
  geofence_name?: string | null;
  geofence_type?: string | null;
  type: MilestoneType;
  source: "gps" | "manual" | "system";
  occurred_at: string;
  latitude?: number | null;
  longitude?: number | null;
  note?: string | null;
}

export interface ManualMilestoneCreate {
  ship_item_id: number;
  type: MilestoneType;
  occurred_at?: string;
  note?: string;
}

export interface ShipItemEta {
  ship_item_id: number;
  status: string;
  eta?: string | null;
  computed_at?: string | null;
  method?: "historical" | "recent_speed" | "default_speed" | null;
  confidence?: number | null;
  remaining_km?: number | null;
  speed_kmh?: number | null;
  delivery_date?: string | null;
  late?: boolean | null;
}

// ---------------------------------------------------------------- customs
export interface CustomsStatusEvent {
  id: number;
  from_status?: string | null;
  to_status?: string | null;
  note?: string | null;
  actor_user_id?: number | null;
  actor_organization_id?: number | null;
  occurred_at: string;
}

export interface CustomsDocument {
  id: number;
  declaration_id: number;
  ship_id: number;
  document_type: string;
  file_ext: string;
  original_filename?: string | null;
  created_at: string;
  presigned_url?: string | null;
}

export interface CustomsDeclaration {
  id: number;
  ship_id: number;
  clearing_agent_id?: number | null;
  declaration_number?: string | null;
  customs_office: string;
  status: string;
  duty_amount?: Money | null;
  duty_currency: string;
  status_changed_at?: string | null;
  released_at?: string | null;
  created_at: string;
  updated_at: string;
  events: CustomsStatusEvent[];
  documents: CustomsDocument[];
}

export interface CustomsDeclarationListResponse {
  status: boolean;
  message?: string | null;
  items: CustomsDeclaration[];
}

// ---------------------------------------------------------------- vault
export interface VaultEntry {
  file: string;
  category: string;
  document_type: string;
  document_id: number;
}

export interface VaultListResponse {
  status: boolean;
  ship_id: number;
  tracking_number?: string | null;
  total: number;
  items: VaultEntry[];
}

export interface ShipItem {
  id: number;
  ship_id: number;
  truck_id: number | null;
  driver_id: number | null;
  transporter_id: number | null;
  transporter_name?: string | null;
  containers: unknown[];
  computed_price: number | string;
  currency: string;
  deleted: boolean;
  created_at: string;
  updated_at: string;
  status?: string;
  origin?: string | null;
  destination?: string | null;
  pickup_date?: string | null;
  delivery_date?: string | null;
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

// Ship types for /cs/ship endpoint
export interface Facility {
  country: string;
  region: string;
  name: string;
  address: string;
  contact_name: string;
  contact_phone_number: string;
  contact_email: string;
}

export interface ShipmentDetailsInfo {
  bill_of_lading_number?: string;
  pickup_number?: string;
  delivery_number?: string;
  notes?: string;
}

/** Shipper info returned by GET /cs/ship/{id} */
export interface ShipShipper {
  id: number;
  name: string;
  email: string;
  phone: string;
  type: string;
  created_at: string;
  updated_at: string;
  deleted?: boolean;
}

// Ship types for /cs/ship endpoint
export interface ShipmentDetail {
  id: number;
  shipper_id: number;
  origin: string;
  destination: string;
  pickup_date: string;
  delivery_date: string;
  pickup_facility?: Facility;
  delivery_facility?: Facility;
  shipment_details?: ShipmentDetailsInfo;
  status: string;
  ship_number?: string;
  tracking_number?: string;
  containers?: ApiContainer[];
  shipper?: ShipShipper;
  created_at?: string;
  updated_at?: string;
  deleted?: boolean;
  organization_id?: number;
}

// Ship types for /cs/ship endpoint
export interface Ship {
  id: number;
  origin: string;
  destination: string;
  departure_date?: string;
  arrival_date?: string;
  pickup_date?: string;
  delivery_date?: string;
  ship_number: string;
  status: string;
  total_containers?: number;
  assigned_containers?: number;
  created_at: string;
  updated_at: string;
}

export interface ShipListResponse {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: Ship[];
}

export interface ShipListParams {
  page?: number;
  per_page?: number;
  status?: string | null;
  search?: string;
  origin?: string | null;
  destination?: string | null;
}

export interface SuggestedTransporter {
  id: number;
  name: string;
  phone: string;
  email: string;
  containers_covered: number;
  available_trucks?: number;
  nearest_distance?: number | null;
}

export interface SuggestedTransportersResponse {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: SuggestedTransporter[];
}

export interface ContainerDetails {
  commodity: string[];
  instruction: string;
}

export interface ReturnLocationInfo {
  country: string;
  city: string;
  port: string;
  address: string;
}

export interface ApiContainer {
  id: number;
  container_number: string;
  container_size: string;
  container_type: string;
  gross_weight: number;
  gross_weight_unit: string;
  tare_weight: number | null;
  container_details: ContainerDetails | null;
  return_location_info: ReturnLocationInfo | null;
  sequencing_priority: number | null;
  recommended_truck_type: string;
  recommended_axle_type: string | null;
  is_returning: boolean;
  status: string;
  ship_id: number;
}

export interface ContainerListParams {
  page?: number;
  per_page?: number;
  ship_id?: string | number;
}

export interface ContainerResponse {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: ApiContainer[];
}
export interface AssignmentRequest {
  ship_id: number;
  transporter_id: number;
  container_ids: number[];
  computed_price: number;
}

export interface AssignmentResponse {
  status: boolean;
  message: string;
  data: ShipItem;
}

/** Body for PATCH /ship-item/{ship_item_id} */
export interface ShipItemUpdateRequest {
  transporter_id: number;
  container_ids: number[];
  computed_price: number;
}

export interface ShipItemUpdateResponse {
  status: boolean;
  error_message?: string;
  success_message?: string;
  result?: string;
}

export interface TransporterOrganization {
  id: number;
  type: string;
  name: string;
  email?: string;
  phone?: string;
  amount?: number;
  available_trucks?: number;
  nearest_distance?: number | null;
}

export interface Quote {
  id: number;
  origin: string;
  destination: string;
  gross_weight_min: number;
  gross_weight_max: number;
  truck_type: string;
  container_size: string;
  axle_type: string;
  amount: number;
  currency: string;
  valid_from: string;
  valid_to: string;
  status: string;
  organization_id: number;
}

export interface TransporterQuote {
  organization: TransporterOrganization;
  price_quotes: Quote[];
}

export type TransporterQuoteResponse = TransporterQuote[];

/**
 * CS ship-item document (GET .../documents/cs).
 * API uses lowercase document_type/status; file_ext may include a leading dot (e.g. ".pdf").
 */
export interface ShipItemDocument {
  id: number;
  document_type: string;
  file_path: string;
  file_ext: string;
  status: string;
  /** Presigned URL when provided by API; otherwise use file_path */
  presigned_url?: string;
  ship_id?: number;
  ship_item_id: number;
  container_id: number | null;
  created_at?: string;
  updated_at?: string;
  filename?: string;
  /** Alias used by some API responses */
  file_name?: string;
  upload_date?: string;
  uploader?: string;
  expired_at?: string;
  rejection_reason?: string;
  deleted?: boolean;
  ship_number?: string;
  organization_id?: number;
  additionalProp1?: Record<string, unknown>;
}

export interface ShipItemDocumentsResponse {
  status: boolean;
  message: string;
  items: ShipItemDocument[];
}

/** GET /ship-item/detail-for-tracking/{id} - Ship item detail for CS tracking */
export interface ShipItemTrackingTruck {
  id: number;
  plate_number: string;
  vin: string;
  truck_type: string;
  capacity_quintal: number;
  status: string;
  make?: string;
  model?: string;
  year?: number | null;
  color?: string;
  organization_id: number;
  created_at: string;
  updated_at: string;
}

export interface ShipItemTrackingDriver {
  id: number;
  first_name: string;
  last_name: string;
  phone_number: string;
  email: string;
  driver_license_number: string;
  status: string;
  organization_id: number;
  created_at: string;
  updated_at: string;
}

export interface ShipItemTrackingTransporter {
  id: number;
  name: string;
  phone: string;
  email: string;
  type: string;
  created_at: string;
  updated_at: string;
}

export interface ShipItemTrackingContainer {
  id: number;
  container_number: string;
  container_size: string;
  container_type: string;
  gross_weight: number;
  gross_weight_unit: string;
  status: string;
  ship_id: number;
  is_returning: boolean;
  created_at: string;
  updated_at: string;
}

export interface ShipItemDetailForTracking {
  id: number;
  ship_id: number;
  status: string;
  currency: string;
  computed_price: number;
  returning_price: number | null;
  truck_id: number | null;
  driver_id: number | null;
  transporter_id: number | null;
  organization_id: number;
  payment_id: number | null;
  deleted: boolean;
  created_at: string;
  updated_at: string;
  truck: ShipItemTrackingTruck | null;
  driver: ShipItemTrackingDriver | null;
  transporter: ShipItemTrackingTransporter | null;
  containers: ShipItemTrackingContainer[];
}

/** GET /cs/{ship_id}/documents - Ship document (read-only for CS) */
export interface ShipDocument {
  id: number;
  ship_id: number;
  document_type: string; // e.g. "BILL_OF_LADING", "PACKING_LIST"
  status: string; // e.g. "approved"
  file_path: string;
  file_ext: string;
  expired_at: string | null;
  rejection_reason: string | null;
  presigned_url: string;
  created_at: string;
  updated_at: string;
}

export interface ShipDocumentsResponse {
  ship_id: number;
  documents: ShipDocument[];
}

/** GET /cs/track-for-cs/{ship_item_id} - Latest truck location for CS tracking */
export interface TrackForCsResult {
  truck_id: number;
  latitude: number;
  longitude: number;
  gps_time: string;
}

export interface TrackForCsResponse {
  status: boolean;
  error_message: string | null;
  success_message: string | null;
  result: TrackForCsResult | null;
}

/** GET /cs/track-for-cs/{ship_id} — Ship-level tracking (all trucks for a ship) */
export interface ShipTrackingReturnLocation {
  country: string;
  city: string;
  port: string;
  address: string;
}

export interface ShipTrackingContainer {
  container_number: string;
  container_size: string;
  container_type: string;
  return_location_info: ShipTrackingReturnLocation | null;
  is_returning: boolean;
}

export interface ShipTrackingShipItem {
  transporter_name: string | null;
  containers: ShipTrackingContainer[];
  origin: string | null;
  destination: string | null;
  pickup_date: string | null;
  delivery_date: string | null;
  status: string;
}

export interface ShipTrackingLocationLog {
  latitude: number;
  longitude: number;
  speed: number;
  direction: number;
  is_moving: boolean;
  accuracy_radius: number;
  parking: boolean;
  park_duration: number;
  total_distance: number;
  gps_time: string;
  server_arrived_time: string;
  update_time: string;
}

export interface ShipTrackingTruck {
  truck_id: number;
  ship_item: ShipTrackingShipItem;
  location_log: ShipTrackingLocationLog[];
  count_location_log: number;
}

export interface ShipTrackingByShipResponse {
  status: boolean;
  error_message: string | null;
  success_message: string | null;
  result: ShipTrackingTruck[];
}

/** GET /ship-item/{id}/documents/status-summary */
export interface ShipItemDocumentsStatusSummary {
  ship_item_id: number;
  document_type?: string;
  status_counts: Record<string, number>;
  total_documents: number;
}

/** GET /ship-item/{id}/documents/required-check */
export interface ShipItemDocumentsRequiredCheck {
  ship_item_id: number;
  has_required_documents: boolean;
  required_document_types: string[];
  allowed_statuses: string[];
  found_document_types: string[];
  missing_document_types: string[];
}

/** Ship item snippet on document search results */
export interface CsDocumentSearchShipItem {
  id: number;
  shipment_id: number;
  customer_name: string;
  price: number;
  currency: string;
}

/** Row from GET /ship-item/documents/search */
export interface CsDocumentSearchDocumentRow extends ShipItemDocument {
  ship_item?: CsDocumentSearchShipItem;
}

export interface CsDocumentSearchResponse {
  documents: CsDocumentSearchDocumentRow[];
  total: number;
  limit: number;
  offset: number;
}

/** GET /ship-item/{ship_item_id}/documents/{document_id}/history */
export interface CsDocumentHistoryEntry {
  action: string;
  timestamp: string;
  user: string;
  user_role: string;
  details: string;
}

export interface CsDocumentHistoryResponse {
  document_id: number;
  history: CsDocumentHistoryEntry[];
}

/** Payment document line in GET .../payment-summary */
export interface CsPaymentSummaryDocument {
  id: number;
  document_type: string;
  file_name: string;
  status: string;
  upload_date: string;
  uploader: string;
  verified_by?: string;
  verified_date?: string;
}

export interface CsPaymentTimelineEntry {
  event: string;
  timestamp: string;
  amount?: number;
  method?: string;
  document_id?: number;
  uploader?: string;
  verified_by?: string;
  [key: string]: unknown;
}

/** GET /ship-item/{ship_item_id}/payment-summary */
export interface CsShipItemPaymentSummary {
  ship_item_id: number;
  shipment_id: number;
  customer_name: string;
  total_amount: number;
  currency: string;
  payment_status: string;
  payment_documents: CsPaymentSummaryDocument[];
  payment_timeline: CsPaymentTimelineEntry[];
}

/** JSON body when export format=json */
export interface CsDocumentsExportJsonResponse {
  documents: Array<{
    id: number;
    ship_item_id: number;
    document_type: string;
    status: string;
    file_name: string;
    upload_date: string;
    uploader: string;
  }>;
  export_date: string;
  total_records: number;
}

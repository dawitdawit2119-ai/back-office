/**
 * Types mirroring the backend contracts used by the CS operations screens.
 * Sources (platform-backend):
 *   src/api/schemas/tracking.py, src/api/schemas/compliance.py,
 *   src/api/schemas/engagement.py, src/api/schemas/generic.py
 */

export type Paginated<T> = {
  status?: boolean;
  message?: string | null;
  items: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
};

export type CudResponse<T> = {
  status: boolean;
  error_message?: string | null;
  success_message?: string | null;
  result?: T | null;
};

/* ------------------------------------------------------------ geofences */

export const GEOFENCE_TYPES = [
  "port",
  "border",
  "dry_port",
  "warehouse",
  "checkpoint",
  "custom",
] as const;
export type GeofenceType = (typeof GEOFENCE_TYPES)[number];

export type LatLng = { latitude: number; longitude: number };

export type Geofence = {
  id: number;
  code: string | null;
  name: string;
  type: GeofenceType;
  latitude: number;
  longitude: number;
  radius_m: number | null;
  polygon: LatLng[] | null;
  organization_id: number | null;
  active: boolean;
  is_approximate: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type GeofenceCreatePayload = {
  name: string;
  code?: string | null;
  type: GeofenceType;
  latitude?: number | null;
  longitude?: number | null;
  radius_m?: number | null;
  polygon?: LatLng[] | null;
  organization_id?: number | null;
  active: boolean;
  is_approximate: boolean;
  notes?: string | null;
};

export type GeofenceUpdatePayload = Partial<GeofenceCreatePayload> & {
  clear_polygon?: boolean;
};

export type GeofenceFilters = {
  page: number;
  per_page: number;
  type?: GeofenceType;
  active?: boolean;
};

/* ------------------------------------------------------------ alerts */

export const ALERT_TYPES = [
  "route_deviation",
  "unusual_stop",
  "night_stop",
  "late",
  "gps_offline",
] as const;
export type AlertType = (typeof ALERT_TYPES)[number];

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

export type TruckAlert = {
  id: number;
  truck_id: number | null;
  ship_item_id: number | null;
  ship_id: number | null;
  transporter_id: number | null;
  driver_id: number | null;
  type: AlertType;
  severity: Severity;
  started_at: string;
  resolved_at: string | null;
  latitude: number | null;
  longitude: number | null;
  details: Record<string, unknown> | null;
  acknowledged_by: number | null;
  acknowledged_at: string | null;
  acknowledgement_note: string | null;
};

export type AlertFilters = {
  page: number;
  per_page: number;
  type?: AlertType;
  severity?: Severity;
  open_only?: boolean;
  acknowledged?: boolean;
  transporter_id?: number;
  ship_id?: number;
};

/* ------------------------------------------------------------ scorecards */

export type DriverScorecardSummary = {
  driver_id: number;
  driver_name: string | null;
  transporter_id: number;
  trips: number;
  average_score: number;
  total_km: number;
  on_time_rate: number | null;
  speeding_events: number;
  harsh_events: number;
  long_unplanned_stops: number;
  last_computed_at: string | null;
};

/** Keys written by src/services/tracking/scorecard.py */
export type TripMetrics = {
  points?: number;
  total_km?: number;
  max_speed_kmh?: number;
  speed_limit_kmh?: number;
  speeding_events?: number;
  speeding_minutes?: number;
  harsh_braking_events?: number;
  harsh_acceleration_events?: number;
  long_unplanned_stops?: number;
  night_stops?: number;
  route_deviation_alerts?: number;
  unusual_stop_alerts?: number;
  on_time?: boolean | null;
  hours_late?: number | null;
  duration_hours?: number;
  speed_unit?: string;
  [key: string]: unknown;
};

export type DriverTripScore = {
  id: number;
  ship_item_id: number;
  ship_id: number;
  driver_id: number;
  truck_id: number | null;
  transporter_id: number;
  trip_started_at: string | null;
  trip_ended_at: string | null;
  total_km: number;
  on_time: boolean | null;
  metrics: TripMetrics;
  score: number;
  computed_at: string;
};

export type ScorecardFilters = {
  page: number;
  per_page: number;
  transporter_id?: number;
  driver_id?: number;
};

/* ------------------------------------------------------------ demurrage */

export type ChargeClock = {
  started_at: string | null;
  stopped_at: string | null;
  running: boolean;
  free_days: number;
  days_used: number;
  free_days_left: number;
  last_free_day: string | null;
  chargeable_days: number;
  charges_to_date: string | number;
  projected_chargeable_days: number;
  projected_charges: string | number;
};

export type DemurrageState = "ok" | "warning" | "accruing" | "closed";

export type ContainerDemurrageStatus = {
  container_id: number;
  container_number: string;
  is_returning: boolean;
  ship_id: number | null;
  tracking_number: string | null;
  shipping_line: string | null;
  currency: string;
  port: ChargeClock;
  detention: ChargeClock | null;
  active_clock: "port" | "detention" | null;
  free_days_left: number | null;
  total_charges_to_date: string | number;
  total_projected_charges: string | number;
  projection_date: string;
  state: DemurrageState | string;
};

export type DemurrageDashboard = {
  status?: boolean;
  message?: string | null;
  as_of: string;
  projection_date: string;
  items: ContainerDemurrageStatus[];
  containers_missing_free_time: number[];
  totals_to_date: Record<string, string | number>;
  totals_projected: Record<string, string | number>;
};

export type DemurrageFilters = {
  shipper_id?: number;
  project_days?: number;
  include_closed?: boolean;
};

/* ------------------------------------------------------------ telegram uploads */

export const TELEGRAM_UPLOAD_STATUSES = ["pending", "confirmed", "rejected"] as const;
export type TelegramUploadStatus = (typeof TELEGRAM_UPLOAD_STATUSES)[number];

export const SHIP_ITEM_DOCUMENT_TYPES = [
  "proof_of_delivery",
  "container_interchange_document",
  "proof_of_delivery_of_document",
] as const;
export type ShipItemDocumentType = (typeof SHIP_ITEM_DOCUMENT_TYPES)[number];

export type TelegramUpload = {
  id: number;
  organization_id: number;
  ship_id: number;
  ship_item_id: number;
  file_kind: string;
  mime_type: string | null;
  caption: string | null;
  from_user_id: number | null;
  from_driver_id: number | null;
  status: TelegramUploadStatus;
  reviewed_by_user_id: number | null;
  reviewed_at: string | null;
  review_note: string | null;
  document_type: ShipItemDocumentType | null;
  container_id: number | null;
  ship_item_document_id: number | null;
  created_at: string;
};

export type TelegramUploadFilters = {
  page: number;
  per_page: number;
  status?: TelegramUploadStatus;
  ship_item_id?: number;
};

export type TelegramUploadReviewPayload = {
  status: "confirmed" | "rejected";
  note?: string | null;
  document_type?: ShipItemDocumentType | null;
  container_id?: number | null;
};

/* ------------------------------------------------------------ notification logs */

export const NOTIFICATION_CHANNELS = ["sms", "telegram", "email"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_STATUSES = [
  "pending",
  "sent",
  "failed",
  "skipped",
  "deferred",
] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

export type NotificationLog = {
  id: number;
  event: string;
  channel: NotificationChannel;
  recipient_type: string;
  recipient_id: number | null;
  recipient_masked: string | null;
  language: string | null;
  status: NotificationStatus;
  provider: string | null;
  provider_message_id: string | null;
  error: string | null;
  attempt_count: number;
  created_at: string;
  sent_at: string | null;
};

export type NotificationLogFilters = {
  page: number;
  per_page: number;
  event?: string;
  channel?: NotificationChannel;
  status?: NotificationStatus;
  recipient_type?: string;
};

/* ------------------------------------------------------------ organizations (lookup) */

export type OrganizationLite = {
  id: number;
  name: string | null;
  type: string;
};

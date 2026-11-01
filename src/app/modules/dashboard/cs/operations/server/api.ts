import { apiRequest, apiRequestResponse } from "@/lib/api";
import type {
  AlertFilters,
  CudResponse,
  DemurrageDashboard,
  DemurrageFilters,
  DriverScorecardSummary,
  DriverTripScore,
  Geofence,
  GeofenceCreatePayload,
  GeofenceFilters,
  GeofenceUpdatePayload,
  NotificationLog,
  NotificationLogFilters,
  OrganizationLite,
  Paginated,
  ScorecardFilters,
  TelegramUpload,
  TelegramUploadFilters,
  TelegramUploadReviewPayload,
  TruckAlert,
} from "./types";

type QueryValue = string | number | boolean | null | undefined;

/** Builds "?a=1&b=2", skipping empty values. */
export function toQuery(params: Record<string, QueryValue>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    qs.append(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/* ------------------------------------------------------------ geofences */

export const listGeofences = (f: GeofenceFilters) =>
  apiRequest<Paginated<Geofence>>(`/cs/tracking/geofences${toQuery(f)}`);

export const createGeofence = (payload: GeofenceCreatePayload) =>
  apiRequest<CudResponse<Geofence>>("/cs/tracking/geofences", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateGeofence = (id: number, payload: GeofenceUpdatePayload) =>
  apiRequest<CudResponse<Geofence>>(`/cs/tracking/geofences/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const seedDefaultGeofences = () =>
  apiRequest<CudResponse<number>>("/cs/tracking/geofences/seed-defaults", {
    method: "POST",
  });

/* ------------------------------------------------------------ alerts */

export const listAlerts = (f: AlertFilters) =>
  apiRequest<Paginated<TruckAlert>>(`/cs/tracking/alerts${toQuery(f)}`);

export const acknowledgeAlert = (id: number, note?: string | null) =>
  apiRequest<CudResponse<TruckAlert>>(`/cs/tracking/alerts/${id}/acknowledge`, {
    method: "PATCH",
    body: JSON.stringify({ note: note || null }),
  });

/* ------------------------------------------------------------ scorecards */

export const listDriverScorecards = (f: ScorecardFilters) =>
  apiRequest<Paginated<DriverScorecardSummary>>(
    `/cs/tracking/driver-scorecards${toQuery(f)}`,
  );

export const listTripScores = (f: ScorecardFilters) =>
  apiRequest<Paginated<DriverTripScore>>(
    `/cs/tracking/driver-trip-scores${toQuery(f)}`,
  );

export const recomputeTripScore = (shipItemId: number) =>
  apiRequest<CudResponse<DriverTripScore>>(
    `/cs/tracking/ship-items/${shipItemId}/trip-score`,
    { method: "POST" },
  );

/* ------------------------------------------------------------ demurrage */

export const getDemurrageDashboard = (f: DemurrageFilters) =>
  apiRequest<DemurrageDashboard>(`/demurrage/dashboard${toQuery(f)}`);

/* ------------------------------------------------------------ telegram uploads */

export const listTelegramUploads = (f: TelegramUploadFilters) =>
  apiRequest<Paginated<TelegramUpload>>(
    `/notifications/telegram-uploads${toQuery(f)}`,
  );

export const reviewTelegramUpload = (
  id: number,
  payload: TelegramUploadReviewPayload,
) =>
  apiRequest<CudResponse<TelegramUpload>>(
    `/notifications/telegram-uploads/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
  );

/** The backend proxies the file from Telegram (bot token never exposed). Returns a Blob. */
export async function fetchTelegramUploadFile(id: number): Promise<Blob> {
  const res = await apiRequestResponse(
    `/notifications/telegram-uploads/${id}/file`,
  );
  return res.blob();
}

/* ------------------------------------------------------------ notification logs */

export const listNotificationLogs = (f: NotificationLogFilters) =>
  apiRequest<Paginated<NotificationLog>>(`/notifications/logs${toQuery(f)}`);

/* ------------------------------------------------------------ organizations */

export const listOrganizationsByType = (type: "shipper" | "transporter") =>
  apiRequest<Paginated<OrganizationLite>>(
    `/organization/${toQuery({ type, per_page: 100, page: 1 })}`,
  );

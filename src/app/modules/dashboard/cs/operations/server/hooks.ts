"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import {
  acknowledgeAlert,
  createGeofence,
  getDemurrageDashboard,
  listAlerts,
  listDriverScorecards,
  listGeofences,
  listNotificationLogs,
  listOrganizationsByType,
  listTelegramUploads,
  listTripScores,
  recomputeTripScore,
  reviewTelegramUpload,
  seedDefaultGeofences,
  updateGeofence,
} from "./api";
import type {
  AlertFilters,
  DemurrageFilters,
  GeofenceCreatePayload,
  GeofenceFilters,
  GeofenceUpdatePayload,
  NotificationLogFilters,
  ScorecardFilters,
  TelegramUploadFilters,
  TelegramUploadReviewPayload,
} from "./types";

export const opsKeys = {
  geofences: (f?: GeofenceFilters) => ["cs-ops", "geofences", f] as const,
  alerts: (f?: AlertFilters) => ["cs-ops", "alerts", f] as const,
  scorecards: (f?: ScorecardFilters) => ["cs-ops", "scorecards", f] as const,
  tripScores: (f?: ScorecardFilters) => ["cs-ops", "trip-scores", f] as const,
  demurrage: (f?: DemurrageFilters) => ["cs-ops", "demurrage", f] as const,
  telegram: (f?: TelegramUploadFilters) => ["cs-ops", "telegram", f] as const,
  notifications: (f?: NotificationLogFilters) =>
    ["cs-ops", "notifications", f] as const,
  orgs: (type: string) => ["cs-ops", "orgs", type] as const,
};

function errorMessage(e: unknown, fallback: string) {
  return e instanceof Error && e.message ? e.message : fallback;
}

/* ------------------------------------------------------------ lookups */

/** id -> name map for shippers / transporters (first 100, CS-only endpoint). */
export function useOrganizations(type: "shipper" | "transporter") {
  return useQuery({
    queryKey: opsKeys.orgs(type),
    queryFn: () => listOrganizationsByType(type),
    staleTime: 5 * 60 * 1000,
    select: (res) => res?.items ?? [],
  });
}

/* ------------------------------------------------------------ geofences */

export function useGeofences(f: GeofenceFilters) {
  return useQuery({
    queryKey: opsKeys.geofences(f),
    queryFn: () => listGeofences(f),
    placeholderData: keepPreviousData,
  });
}

export function useSaveGeofence() {
  const qc = useQueryClient();
  const { t } = useTranslation("operations");
  return useMutation({
    mutationFn: (v: { id?: number; payload: GeofenceCreatePayload | GeofenceUpdatePayload }) =>
      v.id
        ? updateGeofence(v.id, v.payload as GeofenceUpdatePayload)
        : createGeofence(v.payload as GeofenceCreatePayload),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["cs-ops", "geofences"] });
      toast.success(v.id ? t("geofence_updated") : t("geofence_created"));
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

export function useSeedGeofences() {
  const qc = useQueryClient();
  const { t } = useTranslation("operations");
  return useMutation({
    mutationFn: seedDefaultGeofences,
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["cs-ops", "geofences"] });
      toast.success(t("geofences_seeded", { count: res?.result ?? 0 }));
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

/* ------------------------------------------------------------ alerts */

export function useAlerts(f: AlertFilters) {
  return useQuery({
    queryKey: opsKeys.alerts(f),
    queryFn: () => listAlerts(f),
    placeholderData: keepPreviousData,
  });
}

export function useAcknowledgeAlert() {
  const qc = useQueryClient();
  const { t } = useTranslation("operations");
  return useMutation({
    mutationFn: (v: { id: number; note?: string }) => acknowledgeAlert(v.id, v.note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cs-ops", "alerts"] });
      toast.success(t("alert_acknowledged"));
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

/* ------------------------------------------------------------ scorecards */

export function useDriverScorecards(f: ScorecardFilters) {
  return useQuery({
    queryKey: opsKeys.scorecards(f),
    queryFn: () => listDriverScorecards(f),
    placeholderData: keepPreviousData,
  });
}

export function useTripScores(f: ScorecardFilters) {
  return useQuery({
    queryKey: opsKeys.tripScores(f),
    queryFn: () => listTripScores(f),
    placeholderData: keepPreviousData,
  });
}

export function useRecomputeTripScore() {
  const qc = useQueryClient();
  const { t } = useTranslation("operations");
  return useMutation({
    mutationFn: (shipItemId: number) => recomputeTripScore(shipItemId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cs-ops", "scorecards"] });
      qc.invalidateQueries({ queryKey: ["cs-ops", "trip-scores"] });
      toast.success(t("trip_score_recomputed"));
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

/* ------------------------------------------------------------ demurrage */

export function useDemurrageDashboard(f: DemurrageFilters) {
  return useQuery({
    queryKey: opsKeys.demurrage(f),
    queryFn: () => getDemurrageDashboard(f),
    placeholderData: keepPreviousData,
  });
}

/* ------------------------------------------------------------ telegram uploads */

export function useTelegramUploads(f: TelegramUploadFilters) {
  return useQuery({
    queryKey: opsKeys.telegram(f),
    queryFn: () => listTelegramUploads(f),
    placeholderData: keepPreviousData,
  });
}

export function useReviewTelegramUpload() {
  const qc = useQueryClient();
  const { t } = useTranslation("operations");
  return useMutation({
    mutationFn: (v: { id: number; payload: TelegramUploadReviewPayload }) =>
      reviewTelegramUpload(v.id, v.payload),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ["cs-ops", "telegram"] });
      toast.success(
        v.payload.status === "confirmed" ? t("upload_confirmed") : t("upload_rejected"),
      );
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

/* ------------------------------------------------------------ notification logs */

export function useNotificationLogs(f: NotificationLogFilters) {
  return useQuery({
    queryKey: opsKeys.notifications(f),
    queryFn: () => listNotificationLogs(f),
    placeholderData: keepPreviousData,
  });
}

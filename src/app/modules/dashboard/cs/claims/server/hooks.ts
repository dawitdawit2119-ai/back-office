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
  decideClaim,
  getClaim,
  getIncident,
  getOrganizationRatingSummary,
  incidentFromAlert,
  listClaims,
  listIncidentAttachments,
  listIncidents,
  reviewClaim,
  settleClaim,
  updateIncident,
  uploadIncidentAttachment,
} from "./api";
import type {
  ClaimDecisionPayload,
  ClaimFilters,
  IncidentFilters,
  IncidentFromAlertPayload,
  IncidentUpdatePayload,
} from "./types";

export const claimKeys = {
  incidents: (f?: IncidentFilters) => ["cs-claims", "incidents", f] as const,
  incident: (id: number) => ["cs-claims", "incident", id] as const,
  attachments: (id: number) => ["cs-claims", "attachments", id] as const,
  claims: (f?: ClaimFilters) => ["cs-claims", "claims", f] as const,
  claim: (id: number) => ["cs-claims", "claim", id] as const,
  rating: (orgId: number) => ["cs-claims", "rating", orgId] as const,
};

function errorMessage(e: unknown, fallback: string) {
  return e instanceof Error && e.message ? e.message : fallback;
}

/* ------------------------------------------------------------ incidents */

export function useIncidents(f: IncidentFilters) {
  return useQuery({
    queryKey: claimKeys.incidents(f),
    queryFn: () => listIncidents(f),
    placeholderData: keepPreviousData,
  });
}

export function useIncident(id: number | null) {
  return useQuery({
    queryKey: claimKeys.incident(id ?? 0),
    queryFn: () => getIncident(id as number),
    enabled: !!id,
  });
}

export function useIncidentAttachments(id: number | null) {
  return useQuery({
    queryKey: claimKeys.attachments(id ?? 0),
    queryFn: () => listIncidentAttachments(id as number),
    enabled: !!id,
    // presigned URLs expire; refetch when reopened
    staleTime: 60 * 1000,
  });
}

export function useUpdateIncident() {
  const qc = useQueryClient();
  const { t } = useTranslation("claims");
  return useMutation({
    mutationFn: (v: { id: number; payload: IncidentUpdatePayload }) =>
      updateIncident(v.id, v.payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cs-claims"] });
      toast.success(t("incident_updated"));
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

export function useUploadIncidentAttachment() {
  const qc = useQueryClient();
  const { t } = useTranslation("claims");
  return useMutation({
    mutationFn: (v: { id: number; file: File; description?: string }) =>
      uploadIncidentAttachment(v.id, v.file, v.description),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: claimKeys.attachments(v.id) });
      qc.invalidateQueries({ queryKey: ["cs-claims", "incidents"] });
      toast.success(t("attachment_uploaded"));
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

export function useIncidentFromAlert() {
  const qc = useQueryClient();
  const { t } = useTranslation("claims");
  return useMutation({
    mutationFn: (v: { alertId: number; payload?: IncidentFromAlertPayload }) =>
      incidentFromAlert(v.alertId, v.payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["cs-claims", "incidents"] });
      toast.success(res?.success_message || t("incident_created_from_alert"));
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

/* ------------------------------------------------------------ claims */

export function useClaims(f: ClaimFilters, enabled = true) {
  return useQuery({
    queryKey: claimKeys.claims(f),
    queryFn: () => listClaims(f),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useClaim(id: number | null) {
  return useQuery({
    queryKey: claimKeys.claim(id ?? 0),
    queryFn: () => getClaim(id as number),
    enabled: !!id,
  });
}

function useClaimMutation<V>(fn: (v: V) => Promise<unknown>, successKey: string) {
  const qc = useQueryClient();
  const { t } = useTranslation("claims");
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cs-claims"] });
      toast.success(t(successKey));
    },
    onError: (e) => toast.error(errorMessage(e, t("action_failed"))),
  });
}

export function useReviewClaim() {
  return useClaimMutation(
    (v: { id: number; note?: string }) => reviewClaim(v.id, v.note),
    "claim_review_started",
  );
}

export function useDecideClaim() {
  return useClaimMutation(
    (v: { id: number; payload: ClaimDecisionPayload }) => decideClaim(v.id, v.payload),
    "claim_decided",
  );
}

export function useSettleClaim() {
  return useClaimMutation(
    (v: { id: number; settlement_reference?: string; note?: string }) =>
      settleClaim(v.id, {
        settlement_reference: v.settlement_reference || null,
        note: v.note || null,
      }),
    "claim_settled",
  );
}

/* ------------------------------------------------------------ ratings */

export function useOrgRating(orgId: number | null | undefined) {
  return useQuery({
    queryKey: claimKeys.rating(orgId ?? 0),
    queryFn: () => getOrganizationRatingSummary(orgId as number),
    enabled: !!orgId,
    staleTime: 5 * 60 * 1000,
    select: (r) => r?.result ?? null,
  });
}

import { apiFetchJson } from "@/lib/api";
import type {
  DocumentRejection,
  OnboardingDetail,
  OnboardingQueueParams,
  OnboardingQueueResponse,
  OnboardingReviewResult,
} from "./types";

const BASE = "/cs/onboarding";

/** GET /cs/onboarding — KYC review queue, oldest first. */
export function getOnboardingQueue(params: OnboardingQueueParams = {}) {
  const qs = new URLSearchParams();
  qs.set("page", String(params.page ?? 1));
  qs.set("per_page", String(params.per_page ?? 20));
  if (params.status) qs.set("status", params.status);
  if (params.type) qs.set("type", params.type);
  if (params.date_from) qs.set("date_from", params.date_from);
  if (params.date_to) qs.set("date_to", params.date_to);
  if (params.search?.trim()) qs.set("search", params.search.trim().slice(0, 100));
  return apiFetchJson<OnboardingQueueResponse>(`${BASE}?${qs}`);
}

/** GET /cs/onboarding/{org_id} — application detail with documents and duplicate checks. */
export function getOnboardingDetail(orgId: number) {
  return apiFetchJson<OnboardingDetail>(`${BASE}/${orgId}`);
}

/** POST /cs/onboarding/{org_id}/approve — requires status submitted + all required docs approved. */
export function approveOnboarding(orgId: number) {
  return apiFetchJson<OnboardingReviewResult>(`${BASE}/${orgId}/approve`, { method: "POST" });
}

/** POST /cs/onboarding/{org_id}/reject — reason 5..1000 chars. */
export function rejectOnboarding(orgId: number, reason: string) {
  return apiFetchJson<OnboardingReviewResult>(`${BASE}/${orgId}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

/** POST /cs/onboarding/{org_id}/request-changes — reason + optional per-document rejections. */
export function requestOnboardingChanges(
  orgId: number,
  reason: string,
  documentRejections: DocumentRejection[] = [],
) {
  return apiFetchJson<OnboardingReviewResult>(`${BASE}/${orgId}/request-changes`, {
    method: "POST",
    body: JSON.stringify({ reason, document_rejections: documentRejections }),
  });
}

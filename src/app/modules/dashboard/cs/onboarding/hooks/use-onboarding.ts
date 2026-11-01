import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  approveOnboarding,
  getOnboardingDetail,
  getOnboardingQueue,
  rejectOnboarding,
  requestOnboardingChanges,
} from "../server/api";
import type { DocumentRejection, OnboardingQueueParams } from "../server/types";

export const ONBOARDING_QUERY_KEY = "cs-onboarding";

export function useOnboardingQueue(params: OnboardingQueueParams) {
  return useQuery({
    queryKey: [ONBOARDING_QUERY_KEY, "queue", params],
    queryFn: () => getOnboardingQueue(params),
    placeholderData: keepPreviousData,
  });
}

export function useOnboardingDetail(orgId: number) {
  return useQuery({
    queryKey: [ONBOARDING_QUERY_KEY, "detail", orgId],
    queryFn: () => getOnboardingDetail(orgId),
    enabled: Number.isFinite(orgId) && orgId > 0,
  });
}

function useInvalidateOnboarding() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: [ONBOARDING_QUERY_KEY] });
    qc.invalidateQueries({ queryKey: ["organization-documents-all"] });
    qc.invalidateQueries({ queryKey: ["organizations"] });
  };
}

export function useApproveOnboarding(orgId: number) {
  const invalidate = useInvalidateOnboarding();
  return useMutation({
    mutationFn: () => approveOnboarding(orgId),
    onSettled: invalidate,
  });
}

export function useRejectOnboarding(orgId: number) {
  const invalidate = useInvalidateOnboarding();
  return useMutation({
    mutationFn: (reason: string) => rejectOnboarding(orgId, reason),
    onSettled: invalidate,
  });
}

export function useRequestOnboardingChanges(orgId: number) {
  const invalidate = useInvalidateOnboarding();
  return useMutation({
    mutationFn: (vars: { reason: string; documentRejections: DocumentRejection[] }) =>
      requestOnboardingChanges(orgId, vars.reason, vars.documentRejections),
    onSettled: invalidate,
  });
}

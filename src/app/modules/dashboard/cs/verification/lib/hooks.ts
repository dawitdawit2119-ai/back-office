import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { verificationApi } from "./api";
import type {
  ApprovePayload,
  ReasonPayload,
  VerificationListParams,
  VerificationSetting,
} from "./types";

export const VERIFICATION_QUERY_KEY = "cs-verification";

export const verificationKeys = {
  all: [VERIFICATION_QUERY_KEY] as const,
  list: (params: VerificationListParams) => [VERIFICATION_QUERY_KEY, "list", params] as const,
  detail: (id: number) => [VERIFICATION_QUERY_KEY, "detail", id] as const,
  stats: [VERIFICATION_QUERY_KEY, "stats"] as const,
  reasons: [VERIFICATION_QUERY_KEY, "reasons"] as const,
  settings: [VERIFICATION_QUERY_KEY, "settings"] as const,
  orgs: [VERIFICATION_QUERY_KEY, "orgs"] as const,
  me: [VERIFICATION_QUERY_KEY, "me"] as const,
};

export function useVerificationList(params: VerificationListParams, enabled = true) {
  return useQuery({
    queryKey: verificationKeys.list(params),
    queryFn: () => verificationApi.list(params),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    enabled,
  });
}

export function useVerificationDetail(id: number | null) {
  return useQuery({
    queryKey: verificationKeys.detail(id ?? 0),
    queryFn: () => verificationApi.detail(id as number),
    enabled: id !== null && Number.isFinite(id) && id > 0,
  });
}

export function useVerificationStats() {
  return useQuery({
    queryKey: verificationKeys.stats,
    queryFn: verificationApi.stats,
    refetchInterval: 60_000,
    retry: 1,
  });
}

export function useVerificationReasons() {
  return useQuery({
    queryKey: verificationKeys.reasons,
    queryFn: verificationApi.reasons,
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });
}

export function useVerificationSettings() {
  return useQuery({ queryKey: verificationKeys.settings, queryFn: verificationApi.settings });
}

export function useVerificationOrganizations() {
  return useQuery({
    queryKey: verificationKeys.orgs,
    queryFn: verificationApi.organizations,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

/** Current back-office user id (to tell "claimed by me" from "claimed by someone else"). */
export function useCurrentUserId(): number | null {
  const { data } = useQuery({
    queryKey: verificationKeys.me,
    queryFn: verificationApi.me,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const n = Number(data?.user_id ?? data?.id);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: verificationKeys.all });
}

export function useClaim(id: number) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (claim: boolean) => (claim ? verificationApi.claim(id) : verificationApi.unclaim(id)),
    onSettled: invalidate,
  });
}

export function useApprove(id: number) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: ApprovePayload) => verificationApi.approve(id, body),
    onSuccess: invalidate,
  });
}

export function useReject(id: number) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: ReasonPayload) => verificationApi.reject(id, body),
    onSuccess: invalidate,
  });
}

export function useReverse(id: number) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (body: ReasonPayload) => verificationApi.reverse(id, body),
    onSuccess: invalidate,
  });
}

export function useRecheck(id: number) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: () => verificationApi.recheck(id),
    onSettled: invalidate,
  });
}

export function useUpdateSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (setting: VerificationSetting) => verificationApi.updateSetting(setting),
    onSettled: () => qc.invalidateQueries({ queryKey: verificationKeys.settings }),
  });
}

/** Re-renders every `intervalMs` so SLA countdowns stay current. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

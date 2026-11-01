import { apiFetchJson } from "@/lib/api";
import { normalizeList, normalizeSettings, normalizeStats } from "./normalize";
import type {
  ApprovePayload,
  ReasonOption,
  ReasonPayload,
  VerificationDetail,
  VerificationListParams,
  VerificationListResponse,
  VerificationSetting,
  VerificationStats,
} from "./types";

const BASE = "/cs/verifications";

export function listQueryString(params: VerificationListParams): string {
  const qs = new URLSearchParams();
  qs.set("tab", params.tab ?? "queue");
  if (params.status) qs.set("status", params.status);
  if (params.doc_type) qs.set("doc_type", params.doc_type);
  if (params.subject_type) qs.set("subject_type", params.subject_type);
  if (params.risk_level) qs.set("risk_level", params.risk_level);
  if (params.assigned && params.assigned !== "any") qs.set("assigned", params.assigned);
  if (params.organization_id) qs.set("organization_id", String(params.organization_id));
  if (params.overdue) qs.set("overdue", "true");
  if (params.search?.trim()) qs.set("search", params.search.trim().slice(0, 100));
  qs.set("page", String(params.page ?? 1));
  qs.set("per_page", String(params.per_page ?? 20));
  return qs.toString();
}

export const verificationApi = {
  /** GET /cs/verifications — sorted server-side: overdue first, risk high→low, due_at. */
  list: async (params: VerificationListParams): Promise<VerificationListResponse> =>
    normalizeList(await apiFetchJson<unknown>(`${BASE}?${listQueryString(params)}`)),

  /** GET /cs/verifications/{id} — record + presigned URL + history + related records. */
  detail: (id: number) => apiFetchJson<VerificationDetail>(`${BASE}/${id}`),

  claim: (id: number) => apiFetchJson<VerificationDetail>(`${BASE}/${id}/claim`, { method: "POST" }),

  unclaim: (id: number) => apiFetchJson<VerificationDetail>(`${BASE}/${id}/unclaim`, { method: "POST" }),

  /** 409 CHECKS_FAILING when hard checks still fail, unless `override: true` with a note. */
  approve: (id: number, body: ApprovePayload) =>
    apiFetchJson<VerificationDetail>(`${BASE}/${id}/approve`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  reject: (id: number, body: ReasonPayload) =>
    apiFetchJson<VerificationDetail>(`${BASE}/${id}/reject`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  recheck: (id: number) => apiFetchJson<VerificationDetail>(`${BASE}/${id}/recheck`, { method: "POST" }),

  /** Auto-approved / spot check → rejected. */
  reverse: (id: number, body: ReasonPayload) =>
    apiFetchJson<VerificationDetail>(`${BASE}/${id}/reverse`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  stats: async (): Promise<VerificationStats> =>
    normalizeStats(await apiFetchJson<unknown>(`${BASE}/stats`)),

  reasons: async (): Promise<ReasonOption[]> => {
    const raw = await apiFetchJson<unknown>("/cs/verification-reasons");
    const list = Array.isArray(raw)
      ? raw
      : raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown[] }).items)
        ? (raw as { items: unknown[] }).items
        : [];
    return list.filter(
      (r): r is ReasonOption => !!r && typeof r === "object" && typeof (r as ReasonOption).code === "string",
    );
  },

  settings: async (): Promise<VerificationSetting[]> =>
    normalizeSettings(await apiFetchJson<unknown>("/cs/verification-settings")),

  /** PUT /cs/verification-settings — one doc type per call, identified by `doc_type` in the body. */
  updateSetting: (setting: VerificationSetting) =>
    apiFetchJson<unknown>("/cs/verification-settings", {
      method: "PUT",
      body: JSON.stringify({
        doc_type: setting.doc_type,
        mode: setting.mode,
        spot_check_rate: setting.spot_check_rate,
        min_completed_shipments: setting.min_completed_shipments,
        sla_hours: setting.sla_hours,
      }),
    }),

  /** Organization options for the filter. */
  organizations: async (): Promise<{ id: number; name: string | null }[]> => {
    const raw = await apiFetchJson<unknown>("/organization/?per_page=100");
    const items =
      raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown[] }).items)
        ? (raw as { items: { id: number; name: string | null; type?: string }[] }).items
        : [];
    return items.filter((o) => o.type !== "backoffice").map((o) => ({ id: o.id, name: o.name }));
  },

  me: () => apiFetchJson<Record<string, unknown>>("/auth/me"),
};

import { apiRequest } from "@/lib/api";
import { toQuery } from "../../operations/server/api";
import type { CudResponse, Paginated } from "../../operations/server/types";
import type {
  Claim,
  ClaimDecisionPayload,
  ClaimFilters,
  Incident,
  IncidentAttachment,
  IncidentFilters,
  IncidentFromAlertPayload,
  IncidentUpdatePayload,
  OrganizationRatingSummary,
} from "./types";

/* ------------------------------------------------------------ incidents */

export const listIncidents = (f: IncidentFilters) =>
  apiRequest<Paginated<Incident>>(`/incidents${toQuery(f)}`);

export const getIncident = (id: number) => apiRequest<Incident>(`/incidents/${id}`);

export const updateIncident = (id: number, payload: IncidentUpdatePayload) =>
  apiRequest<CudResponse<Incident>>(`/incidents/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const listIncidentAttachments = (id: number) =>
  apiRequest<{ status: boolean; message?: string; items: IncidentAttachment[] }>(
    `/incidents/${id}/attachments`,
  );

export const uploadIncidentAttachment = (id: number, file: File, description?: string) => {
  const fd = new FormData();
  fd.append("file", file);
  if (description) fd.append("description", description);
  return apiRequest<CudResponse<IncidentAttachment>>(`/incidents/${id}/attachments`, {
    method: "POST",
    body: fd,
  });
};

export const incidentFromAlert = (alertId: number, payload: IncidentFromAlertPayload = {}) =>
  apiRequest<CudResponse<Incident>>(`/incidents/from-alert/${alertId}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

/* ------------------------------------------------------------ claims */

export const listClaims = (f: ClaimFilters) =>
  apiRequest<Paginated<Claim>>(`/claims${toQuery(f)}`);

export const getClaim = (id: number) => apiRequest<Claim>(`/claims/${id}`);

export const reviewClaim = (id: number, note?: string | null) =>
  apiRequest<CudResponse<Claim>>(`/claims/${id}/review`, {
    method: "POST",
    body: JSON.stringify({ note: note || null }),
  });

export const decideClaim = (id: number, payload: ClaimDecisionPayload) =>
  apiRequest<CudResponse<Claim>>(`/claims/${id}/decide`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const settleClaim = (
  id: number,
  payload: { settlement_reference?: string | null; note?: string | null },
) =>
  apiRequest<CudResponse<Claim>>(`/claims/${id}/settle`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

/* ------------------------------------------------------------ ratings */

export const getOrganizationRatingSummary = (orgId: number) =>
  apiRequest<CudResponse<OrganizationRatingSummary>>(
    `/ratings/organizations/${orgId}/summary`,
  );

import { apiRequest } from "@/lib/api";
import type { OrganizationType } from "../hooks/use-organizations";

/* -------------------------------------------------------------------------- */
/*                              Organizations                                 */
/* -------------------------------------------------------------------------- */

export function createOrganization(data: {
  type: OrganizationType;
  name: string;
  email?: string;
  phone?: string;
}) {
  return apiRequest("/organization/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateOrganization(
  id: number,
  data: Partial<{
    type: OrganizationType;
    name: string;
    email: string;
    phone: string;
  }>,
) {
  return apiRequest(`/organization/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteOrganization(id: number) {
  return apiRequest<void>(`/organization/${id}`, {
    method: "DELETE",
  });
}

export async function getOrganizationDocumentsForCS(organizationId: number) {
  const res = await apiRequest<{
    items: Record<string, unknown>[];
  }>(`/organization/documents/all?organization_id=${organizationId}`);
  return res.items ?? [];
}

export function getAllDocumentsForCS(params?: {
  page?: number;
  per_page?: number;
  document_type?: string;
  status?: string;
  entity_type?: string;
  organization_id?: number;
}) {
  const qs = new URLSearchParams();

  if (params?.page) qs.append("page", String(params.page));
  if (params?.per_page) qs.append("per_page", String(params.per_page));
  if (params?.document_type) qs.append("document_type", params.document_type);
  if (params?.status) qs.append("status", params.status);
  if (params?.entity_type) qs.append("entity_type", params.entity_type);
  if (params?.organization_id)
    qs.append("organization_id", String(params.organization_id));

  return apiRequest(
    `/organization/documents/all${qs.toString() ? `?${qs}` : ""}`,
  );
}

export function getSingleDocumentForCS(documentId: number) {
  return apiRequest<{
    id: number;
    document_type: string;
    file_path: string;
    presigned_url: string;
    status: string;
    created_at: string;
    updated_at: string;
  }>(`/organization/documents/single/${documentId}`);
}

export function updateDocumentForCS(
  documentId: number,
  payload: {
    status: "approved" | "rejected";
    rejection_reason?: string;
  },
) {
  return apiRequest(`/organization/documents/single/${documentId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

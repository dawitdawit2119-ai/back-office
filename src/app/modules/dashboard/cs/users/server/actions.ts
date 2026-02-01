// modules/dashboard/cs/organization/server/actions.ts
import { apiRequest } from "@/lib/api";

/* ----------------------------- Types ----------------------------- */

export type OrganizationType = "shipper" | "transporter" | "backoffice";

export interface Organization {
  id: number;
  name: string;
  type: OrganizationType;
  email: string | null;
  phone: string | null;
  deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganizationListResponse {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: Organization[];
}

export interface CreateOrganizationInput {
  name: string;
  type: "shipper" | "transporter";
  email?: string;
  phone?: string;
}

export type UpdateOrganizationInput = Partial<CreateOrganizationInput>;

/* ----------------------------- Organizations ----------------------------- */

export function fetchOrganizations(page = 1, perPage = 20) {
  return apiRequest<OrganizationListResponse>(
    `/api/v1/organization/?page=${page}&per_page=${perPage}`,
  );
}

export function createOrganization(data: CreateOrganizationInput) {
  return apiRequest(`/api/v1/organization/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateOrganization(id: number, data: UpdateOrganizationInput) {
  return apiRequest(`/api/v1/organization/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteOrganization(id: number) {
  return apiRequest(`/api/v1/organization/${id}`, {
    method: "DELETE",
  });
}

/* ----------------------------- Documents ----------------------------- */

export type DocumentType =
  | "trade_licence"
  | "authorised_contact_person_company_id"
  | "libre"
  | "driver_id"
  | "driver_license"
  | "other";

export interface OrganizationDocument {
  id: number;
  document_type: string;
  file_path: string;
  presigned_url?: string;
  created_at: string;
  updated_at: string;
}

export async function fetchOrganizationDocuments() {
  const res = await apiRequest<any>(`/api/v1/organization/documents/list`);
  return Array.isArray(res) ? res : res.items ?? [];
}

export function uploadOrganizationDocument(
  document_type: DocumentType,
  file: File,
) {
  const form = new FormData();
  form.append("document_type", document_type);
  form.append("file", file);

  return apiRequest(`/api/v1/organization/documents`, {
    method: "POST",
    body: form,
  });
}

export function deleteOrganizationDocument(documentId: number) {
  return apiRequest(
    `/api/v1/organization/documents/${documentId}/delete`,
    { method: "DELETE" },
  );
}

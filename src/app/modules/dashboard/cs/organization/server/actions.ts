import { apiRequest } from "@/lib/api";
import type { OrganizationType } from "../hooks/use-organizations";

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

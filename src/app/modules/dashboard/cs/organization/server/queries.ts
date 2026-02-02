import { apiRequest } from "@/lib/api";
import type {
  Organization,
  OrganizationListResponse,
} from "../hooks/use-organizations";

export function getOrganizations(page = 1, perPage = 20) {
  return apiRequest<OrganizationListResponse<Organization>>(
    `/organization/?page=${page}&per_page=${perPage}`,
  );
}

export function getOrganizationById(id: number) {
  return apiRequest<Organization>(`/organization/${id}`);
}

import { apiRequest } from "@/lib/api";
import type { UsersListResponse } from "./types";

/**
 * CS: List users with filters
 */
export function getUsers(params?: {
  page?: number;
  per_page?: number;
  organization_id?: number;
  user_type?: string;
  status?: string;
}) {
  const qs = new URLSearchParams();

  if (params?.page) qs.append("page", String(params.page));
  if (params?.per_page) qs.append("per_page", String(params.per_page));
  if (params?.organization_id !== undefined)
    qs.append("organization_id", String(params.organization_id));
  if (params?.user_type)
    qs.append("user_type", params.user_type);
  if (params?.status)
    qs.append("status", params.status);

  return apiRequest<UsersListResponse>(
    `/user${qs.toString() ? `?${qs}` : ""}`,
  );
}

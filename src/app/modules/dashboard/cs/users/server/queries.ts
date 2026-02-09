import { apiRequest } from "@/lib/api";
import type { User, UsersListResponse } from "./types";

/**
 * CS: List users with filters
 * Normalizes response so we always get { items, page, pages } (backend may return array or object).
 */
export async function getUsers(params?: {
  page?: number;
  per_page?: number;
  organization_id?: number;
  user_type?: string;
  status?: string;
}): Promise<UsersListResponse> {
  const qs = new URLSearchParams();

  if (params?.page) qs.append("page", String(params.page));
  if (params?.per_page) qs.append("per_page", String(params.per_page));
  if (params?.organization_id !== undefined)
    qs.append("organization_id", String(params.organization_id));
  if (params?.user_type) qs.append("user_type", params.user_type);
  if (params?.status) qs.append("status", params.status);

  const raw = await apiRequest<UsersListResponse | User[] | { data?: User[] }>(
    `/user/${qs.toString() ? `?${qs}` : ""}`,
  );

  if (Array.isArray(raw)) {
    return {
      status: true,
      message: "OK",
      total: raw.length,
      page: 1,
      per_page: raw.length,
      pages: 1,
      items: raw,
    };
  }

  const obj = raw as Record<string, unknown>;
  const list = Array.isArray(obj.items)
    ? (obj.items as User[])
    : Array.isArray(obj.data)
      ? (obj.data as User[])
      : [];

  return {
    status: (obj.status as boolean) ?? true,
    message: (obj.message as string) ?? "OK",
    total: (obj.total as number) ?? list.length,
    page: (obj.page as number) ?? 1,
    per_page: (obj.per_page as number) ?? list.length,
    pages: (obj.pages as number) ?? 1,
    items: list,
  };
}

import { apiRequest, type OrganizationListResponse } from "@/lib/api";
import type {
  ContractRate,
  ContractRateCreate,
  ContractRateFilters,
  ContractRateListResponse,
  ContractRateMutationResponse,
  ContractRateUpdate,
  OrgOption,
} from "./types";

const BASE = "/cs/pricing/contract-rates";

export function listContractRates(
  f: ContractRateFilters = {},
): Promise<ContractRateListResponse> {
  const qs = new URLSearchParams();
  qs.set("page", String(f.page ?? 1));
  qs.set("per_page", String(f.per_page ?? 20));
  if (f.shipper_id) qs.set("shipper_id", String(f.shipper_id));
  if (f.transporter_id) qs.set("transporter_id", String(f.transporter_id));
  if (f.origin) qs.set("origin", f.origin);
  if (f.destination) qs.set("destination", f.destination);
  if (f.container_size) qs.set("container_size", f.container_size);
  if (f.status) qs.set("status", f.status);
  return apiRequest<ContractRateListResponse>(`${BASE}?${qs}`);
}

export function getContractRate(id: number): Promise<ContractRate> {
  return apiRequest<ContractRate>(`${BASE}/${id}`);
}

export function createContractRate(
  body: ContractRateCreate,
): Promise<ContractRateMutationResponse> {
  return apiRequest<ContractRateMutationResponse>(BASE, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateContractRate(
  id: number,
  body: ContractRateUpdate,
): Promise<ContractRateMutationResponse> {
  return apiRequest<ContractRateMutationResponse>(`${BASE}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function deleteContractRate(id: number): Promise<null> {
  return apiRequest<null>(`${BASE}/${id}`, { method: "DELETE" });
}

/** Organizations of one type for the shipper / transporter pickers (first 100). */
export async function listOrganizationsByType(
  type: "shipper" | "transporter",
): Promise<OrgOption[]> {
  const res = await apiRequest<OrganizationListResponse>(
    `/organization/?type=${type}&per_page=100`,
  );
  return (res?.items ?? [])
    .filter((o) => !o.deleted)
    .map((o) => ({ id: o.id, name: o.name || `#${o.id}` }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

import { apiRequest, apiRequestResponse } from "@/lib/api";
import type {
  AutoOfferRequest,
  AutoOfferResponse,
  CustomsDeclarationListResponse,
  CustomsStatusEvent,
  GenericCudResponse,
  ManualMilestoneCreate,
  Milestone,
  PriceEstimate,
  ShipItemEta,
  ShipLoadOffersResponse,
  VaultListResponse,
} from "./marketplace-types";

type Id = string | number;

// ---------------------------------------------------------------- pricing
export function getPriceEstimateForShip(shipId: Id): Promise<PriceEstimate> {
  return apiRequest<PriceEstimate>(`/cs/pricing/estimate/ship/${shipId}`);
}

// ---------------------------------------------------------------- matching
export function autoOfferShip(
  shipId: Id,
  body: AutoOfferRequest = {},
): Promise<AutoOfferResponse> {
  const payload: AutoOfferRequest = {};
  if (body.top_n) payload.top_n = body.top_n;
  if (body.ttl_minutes) payload.ttl_minutes = body.ttl_minutes;
  return apiRequest<AutoOfferResponse>(`/cs/ship/${shipId}/auto-offer`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getShipLoadOffers(
  shipId: Id,
): Promise<ShipLoadOffersResponse> {
  return apiRequest<ShipLoadOffersResponse>(`/cs/ship/${shipId}/load-offers`);
}

export function cancelShipLoadOffers(shipId: Id): Promise<GenericCudResponse> {
  return apiRequest<GenericCudResponse>(
    `/cs/ship/${shipId}/load-offers/cancel`,
    { method: "POST" },
  );
}

export function cancelLoadOffer(offerId: number): Promise<GenericCudResponse> {
  return apiRequest<GenericCudResponse>(`/cs/load-offers/${offerId}/cancel`, {
    method: "POST",
  });
}

// ---------------------------------------------------------------- tracking
export async function getShipMilestones(shipId: Id): Promise<Milestone[]> {
  const res = await apiRequest<GenericCudResponse<Milestone[]>>(
    `/cs/tracking/ships/${shipId}/milestones`,
  );
  return res?.result ?? [];
}

export function createShipMilestone(
  shipId: Id,
  body: ManualMilestoneCreate,
): Promise<GenericCudResponse<Milestone>> {
  return apiRequest<GenericCudResponse<Milestone>>(
    `/cs/tracking/ships/${shipId}/milestones`,
    { method: "POST", body: JSON.stringify(body) },
  );
}

export async function getShipEta(shipId: Id): Promise<ShipItemEta[]> {
  const res = await apiRequest<GenericCudResponse<ShipItemEta[]>>(
    `/cs/tracking/ships/${shipId}/eta`,
  );
  return res?.result ?? [];
}

// ---------------------------------------------------------------- customs
export function getShipCustomsDeclarations(
  shipId: Id,
): Promise<CustomsDeclarationListResponse> {
  return apiRequest<CustomsDeclarationListResponse>(
    `/customs/ships/${shipId}/declarations`,
  );
}

export function addCustomsDeclarationNote(
  declarationId: number,
  note: string,
): Promise<GenericCudResponse<CustomsStatusEvent>> {
  return apiRequest<GenericCudResponse<CustomsStatusEvent>>(
    `/customs/declarations/${declarationId}/notes`,
    { method: "POST", body: JSON.stringify({ note }) },
  );
}

// ---------------------------------------------------------------- document vault
export function getShipVault(shipId: Id): Promise<VaultListResponse> {
  return apiRequest<VaultListResponse>(`/document-vault/ships/${shipId}`);
}

/** Reads `filename*=UTF-8''...` or `filename="..."` from a Content-Disposition header. */
export function filenameFromContentDisposition(
  header: string | null,
): string | null {
  if (!header) return null;
  const star = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {
      /* fall through */
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header);
  return plain?.[1]?.trim() || null;
}

/** Downloads the ship's document ZIP with the auth header and saves it in the browser. */
export async function downloadShipVaultZip(shipId: Id): Promise<string> {
  const res = await apiRequestResponse(
    `/document-vault/ships/${shipId}/download`,
    { headers: { Accept: "application/zip" } },
  );
  const filename =
    filenameFromContentDisposition(res.headers.get("content-disposition")) ??
    `ship_${shipId}_documents.zip`;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

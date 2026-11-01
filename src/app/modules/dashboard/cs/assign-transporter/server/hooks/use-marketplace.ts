"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/lib/i18n";
import { getApiErrorInfo } from "../api-error";
import {
  addCustomsDeclarationNote,
  autoOfferShip,
  cancelLoadOffer,
  cancelShipLoadOffers,
  createShipMilestone,
  downloadShipVaultZip,
  getPriceEstimateForShip,
  getShipCustomsDeclarations,
  getShipEta,
  getShipLoadOffers,
  getShipMilestones,
  getShipVault,
} from "../marketplace-api";
import type {
  AutoOfferRequest,
  ManualMilestoneCreate,
} from "../marketplace-types";

type Id = string | number;

const tp = (key: string, opts?: Record<string, unknown>) =>
  i18n.t(key, { ns: "pricing", ...opts }) as string;

export const marketplaceKeys = {
  estimate: (shipId: Id) => ["cs-price-estimate", String(shipId)] as const,
  loadOffers: (shipId: Id) => ["cs-load-offers", String(shipId)] as const,
  milestones: (shipId: Id) => ["cs-ship-milestones", String(shipId)] as const,
  eta: (shipId: Id) => ["cs-ship-eta", String(shipId)] as const,
  customs: (shipId: Id) => ["cs-ship-customs", String(shipId)] as const,
  vault: (shipId: Id) => ["cs-ship-vault", String(shipId)] as const,
};

/** Refreshes every view that depends on the ship's pricing / status. */
export function invalidateShipViews(qc: QueryClient, shipId?: Id) {
  if (shipId != null) {
    qc.invalidateQueries({ queryKey: ["ship-detail", String(shipId)] });
    qc.invalidateQueries({ queryKey: ["ship-detail", Number(shipId)] });
    qc.invalidateQueries({ queryKey: marketplaceKeys.loadOffers(shipId) });
    qc.invalidateQueries({ queryKey: marketplaceKeys.estimate(shipId) });
  } else {
    qc.invalidateQueries({ queryKey: ["ship-detail"] });
    qc.invalidateQueries({ queryKey: ["cs-load-offers"] });
  }
  qc.invalidateQueries({ queryKey: ["ship-items"] });
  qc.invalidateQueries({ queryKey: ["ship-containers"] });
  qc.invalidateQueries({ queryKey: ["ships"] });
}

// ---------------------------------------------------------------- estimate
export function usePriceEstimate(shipId: Id, enabled = true) {
  return useQuery({
    queryKey: marketplaceKeys.estimate(shipId),
    queryFn: () => getPriceEstimateForShip(shipId),
    enabled: !!shipId && enabled,
    staleTime: 60_000,
    retry: false,
  });
}

// ---------------------------------------------------------------- load offers
export function useLoadOffers(shipId: Id, enabled = true) {
  return useQuery({
    queryKey: marketplaceKeys.loadOffers(shipId),
    queryFn: () => getShipLoadOffers(shipId),
    enabled: !!shipId && enabled,
    retry: false,
    // Live panel: poll while any offer is still open
    refetchInterval: (query) =>
      query.state.data?.items?.some((o) => o.status === "offered")
        ? 15_000
        : false,
  });
}

export function useAutoOffer(shipId: Id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AutoOfferRequest) => autoOfferShip(shipId, body),
    onSuccess: (res) => {
      const r = res?.result;
      toast.success(
        tp("auto_offer_success", {
          count: r?.offers_created ?? 0,
          groups: r?.offer_groups?.length ?? 0,
        }),
      );
      if (r?.unmatched_loads?.length) {
        toast.warning(
          tp("auto_offer_unmatched", { count: r.unmatched_loads.length }),
        );
      }
      qc.invalidateQueries({ queryKey: marketplaceKeys.loadOffers(shipId) });
    },
    onError: (error) => {
      const info = getApiErrorInfo(error, tp("auto_offer_failed"));
      if (info.code === "NOTHING_TO_OFFER") toast.info(tp("err_nothing_to_offer"));
      else if (info.code === "INVALID_SHIP_STATUS")
        toast.error(tp("err_auto_offer_status"));
      else toast.error(info.message);
    },
  });
}

export function useCancelLoadOffer(shipId: Id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (offerId: number) => cancelLoadOffer(offerId),
    onSuccess: () => {
      toast.success(tp("offer_cancelled"));
      qc.invalidateQueries({ queryKey: marketplaceKeys.loadOffers(shipId) });
    },
    onError: (error) => {
      const info = getApiErrorInfo(error, tp("cancel_failed"));
      toast.error(
        info.code === "OFFER_NOT_OPEN" ? tp("err_offer_not_open") : info.message,
      );
      qc.invalidateQueries({ queryKey: marketplaceKeys.loadOffers(shipId) });
    },
  });
}

export function useCancelAllLoadOffers(shipId: Id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => cancelShipLoadOffers(shipId),
    onSuccess: (res) => {
      toast.success(res?.success_message || tp("offers_cancelled"));
      qc.invalidateQueries({ queryKey: marketplaceKeys.loadOffers(shipId) });
    },
    onError: (error) => {
      toast.error(getApiErrorInfo(error, tp("cancel_failed")).message);
    },
  });
}

// ---------------------------------------------------------------- tracking
export function useShipMilestones(shipId: Id, enabled = true) {
  return useQuery({
    queryKey: marketplaceKeys.milestones(shipId),
    queryFn: () => getShipMilestones(shipId),
    enabled: !!shipId && enabled,
    retry: false,
  });
}

export function useCreateMilestone(shipId: Id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ManualMilestoneCreate) =>
      createShipMilestone(shipId, body),
    onSuccess: () => {
      toast.success(tp("milestone_added"));
      qc.invalidateQueries({ queryKey: marketplaceKeys.milestones(shipId) });
      qc.invalidateQueries({ queryKey: marketplaceKeys.eta(shipId) });
    },
    onError: (error) => {
      const info = getApiErrorInfo(error, tp("milestone_failed"));
      toast.error(
        info.code === "MILESTONE_EXISTS" ? tp("err_milestone_exists") : info.message,
      );
    },
  });
}

export function useShipEta(shipId: Id, enabled = true) {
  return useQuery({
    queryKey: marketplaceKeys.eta(shipId),
    queryFn: () => getShipEta(shipId),
    enabled: !!shipId && enabled,
    retry: false,
    refetchInterval: 120_000,
  });
}

// ---------------------------------------------------------------- customs
export function useShipCustomsDeclarations(shipId: Id, enabled = true) {
  return useQuery({
    queryKey: marketplaceKeys.customs(shipId),
    queryFn: () => getShipCustomsDeclarations(shipId),
    enabled: !!shipId && enabled,
    retry: false,
  });
}

export function useAddCustomsNote(shipId: Id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { declarationId: number; note: string }) =>
      addCustomsDeclarationNote(v.declarationId, v.note),
    onSuccess: () => {
      toast.success(tp("customs_note_added"));
      qc.invalidateQueries({ queryKey: marketplaceKeys.customs(shipId) });
    },
    onError: (error) => {
      toast.error(getApiErrorInfo(error, tp("customs_note_failed")).message);
    },
  });
}

// ---------------------------------------------------------------- vault
export function useShipVault(shipId: Id, enabled = true) {
  return useQuery({
    queryKey: marketplaceKeys.vault(shipId),
    queryFn: () => getShipVault(shipId),
    enabled: !!shipId && enabled,
    retry: false,
  });
}

export function useDownloadShipVault(shipId: Id) {
  return useMutation({
    mutationFn: () => downloadShipVaultZip(shipId),
    onSuccess: (filename) => {
      toast.success(tp("vault_download_started", { filename }));
    },
    onError: (error) => {
      toast.error(getApiErrorInfo(error, tp("vault_download_failed")).message);
    },
  });
}

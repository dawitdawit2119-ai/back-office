"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/lib/i18n";
import { getApiErrorInfo } from "@/app/modules/dashboard/cs/assign-transporter/server/api-error";
import {
  createContractRate,
  deleteContractRate,
  listContractRates,
  listOrganizationsByType,
  updateContractRate,
} from "./api";
import type {
  ContractRateCreate,
  ContractRateFilters,
  ContractRateUpdate,
} from "./types";

const tp = (key: string) => i18n.t(key, { ns: "pricing" }) as string;

export const CONTRACT_RATES_KEY = "cs-contract-rates";

export function useContractRates(filters: ContractRateFilters) {
  return useQuery({
    queryKey: [CONTRACT_RATES_KEY, filters],
    queryFn: () => listContractRates(filters),
    placeholderData: (prev) => prev,
  });
}

export function useOrganizations(type: "shipper" | "transporter") {
  return useQuery({
    queryKey: ["cs-org-options", type],
    queryFn: () => listOrganizationsByType(type),
    staleTime: 5 * 60_000,
  });
}

/** Maps a contract rate API error to a translated message (409 overlap is the important one). */
export function contractRateErrorMessage(error: unknown, fallbackKey: string): string {
  const info = getApiErrorInfo(error, tp(fallbackKey));
  switch (info.code) {
    case "CONTRACT_RATE_OVERLAP":
      return tp("cr_err_overlap");
    case "INVALID_VALIDITY":
      return info.message.includes("ended") ? tp("cr_err_active_ended") : tp("cr_err_valid_to_after");
    case "INVALID_SHIPPER":
      return tp("cr_err_invalid_shipper");
    case "INVALID_TRANSPORTER":
      return tp("cr_err_invalid_transporter");
    default:
      return info.message;
  }
}

export function useCreateContractRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ContractRateCreate) => createContractRate(body),
    onSuccess: () => {
      toast.success(tp("cr_created"));
      qc.invalidateQueries({ queryKey: [CONTRACT_RATES_KEY] });
    },
  });
}

export function useUpdateContractRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; body: ContractRateUpdate }) =>
      updateContractRate(v.id, v.body),
    onSuccess: () => {
      toast.success(tp("cr_updated"));
      qc.invalidateQueries({ queryKey: [CONTRACT_RATES_KEY] });
    },
  });
}

export function useDeleteContractRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteContractRate(id),
    onSuccess: () => {
      toast.success(tp("cr_deleted"));
      qc.invalidateQueries({ queryKey: [CONTRACT_RATES_KEY] });
    },
    onError: (error) => {
      toast.error(contractRateErrorMessage(error, "cr_delete_failed"));
    },
  });
}

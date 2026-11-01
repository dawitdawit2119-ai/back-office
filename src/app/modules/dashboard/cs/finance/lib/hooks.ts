"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { api } from "@/lib/api";
import { financeApi } from "./api";
import type {
  FuelAdvanceFilters,
  InvoiceFilters,
  OrgOption,
  PayableFilters,
  PayoutAccountFilters,
  PayoutFilters,
  ShipInsuranceFilters,
} from "./types";

export const financeKeys = {
  all: ["finance-cs"] as const,
  payables: (f: PayableFilters) => ["finance-cs", "payables", f] as const,
  payable: (id: number) => ["finance-cs", "payable", id] as const,
  shipClaims: (shipId: number) => ["finance-cs", "ship-claims", shipId] as const,
  payouts: (f: PayoutFilters) => ["finance-cs", "payouts", f] as const,
  payout: (id: number) => ["finance-cs", "payout", id] as const,
  summary: (day: string) => ["finance-cs", "payout-summary", day] as const,
  bankBatches: (page: number) => ["finance-cs", "bank-batches", page] as const,
  bankBatch: (id: number) => ["finance-cs", "bank-batch", id] as const,
  banks: ["finance-cs", "banks"] as const,
  accounts: (f: PayoutAccountFilters) => ["finance-cs", "accounts", f] as const,
  account: (id: number) => ["finance-cs", "account", id] as const,
  fuelAdvances: (f: FuelAdvanceFilters) => ["finance-cs", "fuel-advances", f] as const,
  invoices: (f: InvoiceFilters) => ["finance-cs", "invoices", f] as const,
  invoice: (id: number) => ["finance-cs", "invoice", id] as const,
  creditTerms: (shipperId: number) => ["finance-cs", "credit-terms", shipperId] as const,
  products: ["finance-cs", "insurance-products"] as const,
  shipInsurances: (f: ShipInsuranceFilters) => ["finance-cs", "ship-insurances", f] as const,
  quoteAcceptances: (shipId: number) => ["finance-cs", "quote-acceptances", shipId] as const,
  orgs: (type: string) => ["finance-cs", "orgs", type] as const,
  me: ["finance-cs", "me"] as const,
};

// ---------------------------------------------------------------- queries
export const usePayables = (f: PayableFilters) =>
  useQuery({ queryKey: financeKeys.payables(f), queryFn: () => financeApi.listPayables(f), placeholderData: keepPreviousData });

export const usePayable = (id: number) =>
  useQuery({ queryKey: financeKeys.payable(id), queryFn: () => financeApi.getPayable(id), enabled: id > 0 });

export const useShipClaims = (shipId: number | undefined) =>
  useQuery({
    queryKey: financeKeys.shipClaims(shipId ?? 0),
    queryFn: () => financeApi.listShipClaims(shipId as number),
    enabled: !!shipId,
    retry: false,
  });

export const usePayouts = (f: PayoutFilters, enabled = true) =>
  useQuery({
    queryKey: financeKeys.payouts(f),
    queryFn: () => financeApi.listPayouts(f),
    placeholderData: keepPreviousData,
    enabled,
  });

export const usePayout = (id: number) =>
  useQuery({ queryKey: financeKeys.payout(id), queryFn: () => financeApi.getPayout(id), enabled: id > 0 });

export const usePayoutSummary = (day: string) =>
  useQuery({ queryKey: financeKeys.summary(day), queryFn: () => financeApi.payoutSummary(day || undefined) });

export const useBankBatches = (page: number) =>
  useQuery({
    queryKey: financeKeys.bankBatches(page),
    queryFn: () => financeApi.listBankBatches(page, 20),
    placeholderData: keepPreviousData,
  });

export const useBankBatch = (id: number) =>
  useQuery({ queryKey: financeKeys.bankBatch(id), queryFn: () => financeApi.getBankBatch(id), enabled: id > 0 });

export const useBanks = () =>
  useQuery({ queryKey: financeKeys.banks, queryFn: financeApi.listBanks, staleTime: 60 * 60 * 1000 });

/** code -> display name, from the banks endpoint. */
export function useBankNames(): Record<string, string> {
  const { data } = useBanks();
  return useMemo(() => Object.fromEntries((data ?? []).map((b) => [b.code, b.name])), [data]);
}

export const usePayoutAccounts = (f: PayoutAccountFilters, enabled = true) =>
  useQuery({
    queryKey: financeKeys.accounts(f),
    queryFn: () => financeApi.listPayoutAccounts(f),
    placeholderData: keepPreviousData,
    enabled,
  });

export const usePayoutAccount = (id: number) =>
  useQuery({ queryKey: financeKeys.account(id), queryFn: () => financeApi.getPayoutAccount(id), enabled: id > 0 });

export const useFuelAdvances = (f: FuelAdvanceFilters) =>
  useQuery({
    queryKey: financeKeys.fuelAdvances(f),
    queryFn: () => financeApi.listFuelAdvances(f),
    placeholderData: keepPreviousData,
  });

export const useInvoices = (f: InvoiceFilters) =>
  useQuery({ queryKey: financeKeys.invoices(f), queryFn: () => financeApi.listInvoices(f), placeholderData: keepPreviousData });

export const useInvoice = (id: number) =>
  useQuery({ queryKey: financeKeys.invoice(id), queryFn: () => financeApi.getInvoice(id), enabled: id > 0 });

export const useCreditTerms = (shipperId: number | undefined) =>
  useQuery({
    queryKey: financeKeys.creditTerms(shipperId ?? 0),
    queryFn: () => financeApi.getCreditTerms(shipperId as number),
    enabled: !!shipperId,
  });

export const useInsuranceProducts = () =>
  useQuery({ queryKey: financeKeys.products, queryFn: () => financeApi.listInsuranceProducts() });

export const useShipInsurances = (f: ShipInsuranceFilters) =>
  useQuery({
    queryKey: financeKeys.shipInsurances(f),
    queryFn: () => financeApi.listShipInsurances(f),
    placeholderData: keepPreviousData,
  });

export const useQuoteAcceptances = (shipId: number | undefined) =>
  useQuery({
    queryKey: financeKeys.quoteAcceptances(shipId ?? 0),
    queryFn: () => financeApi.listQuoteAcceptances(shipId as number),
    enabled: !!shipId,
  });

/** First 100 organizations of a type, for pickers and id -> name display. */
export const useOrganizations = (type: "shipper" | "transporter") =>
  useQuery({
    queryKey: financeKeys.orgs(type),
    queryFn: () => financeApi.listOrganizations(type),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

export function useOrgNames(type: "shipper" | "transporter"): (id: number | null | undefined) => string {
  const { data } = useOrganizations(type);
  return useMemo(() => {
    const map = new Map<number, OrgOption>((data?.items ?? []).map((o) => [o.id, o]));
    return (id) => {
      if (id === null || id === undefined) return "—";
      const name = map.get(id)?.name;
      return name ? `${name} (#${id})` : `#${id}`;
    };
  }, [data]);
}

/** Current back-office user id (for the four-eyes hint on payout accounts). */
export function useCurrentUserId(): number | null {
  const { data } = useQuery({ queryKey: financeKeys.me, queryFn: api.me, staleTime: 10 * 60 * 1000, retry: false });
  const n = Number(data?.user_id);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// ---------------------------------------------------------------- mutations
/** Wraps a finance mutation and refreshes every finance query on success. */
export function useFinanceMutation<TVars, TResult>(fn: (vars: TVars) => Promise<TResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: financeKeys.all }),
  });
}

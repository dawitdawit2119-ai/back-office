"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getRejectedShipItems } from "../api";
import type { ShipItemListParams } from "../types";

export const REJECTED_SHIP_ITEMS_QUERY_KEY = "rejected-ship-items";

export function useRejectedShipItems(params: ShipItemListParams = {}) {
  const hasShipId = params.ship_id != null;
  return useQuery({
    queryKey: [REJECTED_SHIP_ITEMS_QUERY_KEY, params],
    queryFn: () => getRejectedShipItems(params),
    enabled: hasShipId,
    placeholderData: keepPreviousData,
    staleTime: 30000,
    gcTime: 5 * 60 * 1000,
  });
}

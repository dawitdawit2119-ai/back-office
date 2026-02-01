"use client";

import { useQuery } from "@tanstack/react-query";
import { getShipItems } from "../api";
import type { ShipItemListParams } from "../types";

export const SHIP_ITEMS_QUERY_KEY = "ship-items";

/**
 * Hook to fetch ship items with TanStack Query
 * When ship_id is provided, only runs when ship_id is valid
 */
export function useShipItems(params: ShipItemListParams = {}) {
  const hasShipId = params.ship_id != null;
  return useQuery({
    queryKey: [SHIP_ITEMS_QUERY_KEY, params],
    queryFn: () => getShipItems(params),
    enabled: hasShipId,
    staleTime: 30000,
    gcTime: 5 * 60 * 1000,
  });
}

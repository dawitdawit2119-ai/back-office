"use client";

import { useQuery } from "@tanstack/react-query";
import { getShipItems } from "../api";
import type { ShipItemListParams } from "../types";

export const SHIP_ITEMS_QUERY_KEY = "ship-items";

/**
 * Hook to fetch ship items with TanStack Query
 */
export function useShipItems(params: ShipItemListParams = {}) {
  return useQuery({
    queryKey: [SHIP_ITEMS_QUERY_KEY, params],
    queryFn: () => getShipItems(params),
    staleTime: 30000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
  });
}


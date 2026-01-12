"use client";

import { useQuery } from "@tanstack/react-query";
import { getShips } from "../api";
import type { ShipListParams } from "../types";

export const SHIPS_QUERY_KEY = "ships";

/**
 * Hook to fetch ships with TanStack Query
 */
export function useShips(params: ShipListParams = {}) {
    return useQuery({
        queryKey: [SHIPS_QUERY_KEY, params],
        queryFn: () => getShips(params),
        staleTime: 30000, // Consider data fresh for 30 seconds
        gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
    });
}

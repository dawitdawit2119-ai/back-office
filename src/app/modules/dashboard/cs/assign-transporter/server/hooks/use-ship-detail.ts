"use client";

import { useQuery } from "@tanstack/react-query";
import { getShipById } from "../api";

export const SHIP_DETAIL_QUERY_KEY = "ship-detail";

/**
 * Hook to fetch ship details by ID
 */
export function useShipDetail(id: string | number) {
    return useQuery({
        queryKey: [SHIP_DETAIL_QUERY_KEY, id],
        queryFn: () => getShipById(id),
        staleTime: 60000, // 1 minute
        gcTime: 5 * 60 * 1000, // 5 minutes
        enabled: !!id,
        retry: 1,
    });
}

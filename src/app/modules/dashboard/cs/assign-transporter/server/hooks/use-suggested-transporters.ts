"use client";

import { useQuery } from "@tanstack/react-query";
import { getSuggestedTransporters } from "../api";

export const SUGGESTED_TRANSPORTERS_QUERY_KEY = "suggested-transporters";

/**
 * Hook to fetch suggested transporters for a ship with TanStack Query
 */
export function useSuggestedTransporters(
  shipId: string | number,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [SUGGESTED_TRANSPORTERS_QUERY_KEY, shipId],
    queryFn: () => getSuggestedTransporters(shipId),
    staleTime: 60000, // Consider data fresh for 1 minute
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
    enabled: options?.enabled !== false && !!shipId,
  });
}

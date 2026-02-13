"use client";

import { useQuery } from "@tanstack/react-query";
import { getTrackForCs } from "../api";

export const TRACK_FOR_CS_QUERY_KEY = "track-for-cs";

/**
 * Hook to fetch latest truck location for a ship item (CS tracking).
 * GET /cs/track-for-cs/{ship_item_id}
 * Polls every 30s when enabled to keep location updated.
 */
export function useTrackForCs(shipItemId: number | undefined) {
  return useQuery({
    queryKey: [TRACK_FOR_CS_QUERY_KEY, shipItemId],
    queryFn: async () => {
      try {
        const res = await getTrackForCs(shipItemId!);
        return res.result ?? null;
      } catch {
        return null;
      }
    },
    enabled: !!shipItemId,
    refetchInterval: 30 * 1000, // 30 seconds
    staleTime: 20 * 1000,
    retry: false,
  });
}

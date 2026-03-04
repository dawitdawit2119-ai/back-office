"use client";

import { useQuery } from "@tanstack/react-query";
import { getTrackForCsByShipId } from "../api";

export const TRACK_SHIP_QUERY_KEY = "track-ship-for-cs";

/**
 * Hook to fetch tracking data for all trucks assigned to a ship.
 * GET /cs/track-for-cs/{ship_id}
 * Polls every 30s to keep location updated.
 */
export function useTrackShip(shipId: number | undefined) {
    return useQuery({
        queryKey: [TRACK_SHIP_QUERY_KEY, shipId],
        queryFn: async () => {
            const res = await getTrackForCsByShipId(shipId!);
            return res.result ?? [];
        },
        enabled: !!shipId,
        refetchInterval: 30 * 1000,
        staleTime: 20 * 1000,
        retry: 1,
    });
}

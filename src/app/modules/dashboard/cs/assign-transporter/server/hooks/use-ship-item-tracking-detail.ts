"use client";

import { useQuery } from "@tanstack/react-query";
import { getShipItemDetailForTracking } from "../api";

export const SHIP_ITEM_TRACKING_DETAIL_QUERY_KEY = "ship-item-tracking-detail";

/**
 * Hook to fetch ship item detail for CS tracking view
 * GET /ship-item/detail-for-tracking/{id}
 */
export function useShipItemDetailForTracking(shipItemId: number | undefined) {
  return useQuery({
    queryKey: [SHIP_ITEM_TRACKING_DETAIL_QUERY_KEY, shipItemId],
    queryFn: () => getShipItemDetailForTracking(shipItemId!),
    enabled: !!shipItemId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

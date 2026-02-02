"use client";

import { useQuery } from "@tanstack/react-query";
import { getShipItemDocuments } from "../api";

export const SHIP_ITEM_DOCUMENTS_QUERY_KEY = "ship-item-documents";

/**
 * Hook to fetch documents for a ship item
 */
export function useShipItemDocuments(shipItemId: number | undefined) {
    return useQuery({
        queryKey: [SHIP_ITEM_DOCUMENTS_QUERY_KEY, shipItemId],
        queryFn: () => getShipItemDocuments(shipItemId!),
        enabled: !!shipItemId,
        staleTime: 5 * 60 * 1000, // 5 minutes
    });
}

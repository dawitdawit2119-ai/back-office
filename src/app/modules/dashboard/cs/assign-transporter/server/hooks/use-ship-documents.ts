"use client";

import { useQuery } from "@tanstack/react-query";
import { getShipDocuments } from "../api";

export const SHIP_DOCUMENTS_QUERY_KEY = "ship-documents";

/**
 * Hook to fetch ship documents (CS read-only)
 * GET /cs/{ship_id}/documents
 */
export function useShipDocuments(shipId: string | number) {
  return useQuery({
    queryKey: [SHIP_DOCUMENTS_QUERY_KEY, shipId],
    queryFn: () => getShipDocuments(shipId),
    staleTime: 60_000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
    enabled: !!shipId,
    retry: 1,
  });
}

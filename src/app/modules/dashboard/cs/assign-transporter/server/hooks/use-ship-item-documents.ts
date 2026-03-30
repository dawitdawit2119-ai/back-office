"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getShipItemDocuments,
  type GetShipItemDocumentsCsParams,
} from "../api";

export const SHIP_ITEM_DOCUMENTS_QUERY_KEY = "ship-item-documents";

function toQueryShipItemId(
  shipItemId: number | null | undefined,
): number | undefined {
  if (shipItemId == null) return undefined;
  const n = Number(shipItemId);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n;
}

/**
 * Hook to fetch documents for a ship item (CS read-only list endpoint).
 * @param open When false, the query does not run (e.g. dialog closed).
 */
export function useShipItemDocuments(
  shipItemId: number | null | undefined,
  params?: GetShipItemDocumentsCsParams,
  open = true,
) {
  const id = toQueryShipItemId(shipItemId);
  return useQuery({
    queryKey: [SHIP_ITEM_DOCUMENTS_QUERY_KEY, id, params ?? {}],
    queryFn: () => getShipItemDocuments(id!, params),
    enabled: open && id !== undefined,
    staleTime: 0,
  });
}

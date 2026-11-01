import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchJson } from "@/lib/api";

/** Shared with assign-transporter's useShipDocuments (same key prefix → same invalidation). */
export const SHIP_DOCUMENTS_REVIEW_KEY = "ship-documents";

export type ShipDocumentType = "BILL_OF_LADING" | "PACKING_LIST" | "OTHER";
export type ShipDocumentStatus = "approved" | "pending" | "in_active";

export type ShipDocument = {
  id: number;
  ship_id: number;
  document_type: ShipDocumentType | string;
  status: ShipDocumentStatus;
  file_path: string;
  file_ext: string;
  expired_at: string | null;
  rejection_reason: string | null;
  presigned_url?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type ShipDocumentsResult = { ship_id: number; documents: ShipDocument[] };

/** GET /cs/{ship_id}/documents */
export function useShipDocumentsForReview(shipId: number | string) {
  return useQuery({
    queryKey: [SHIP_DOCUMENTS_REVIEW_KEY, shipId],
    queryFn: () => apiFetchJson<ShipDocumentsResult>(`/cs/${shipId}/documents`),
    enabled: !!shipId,
    staleTime: 30_000,
  });
}

/** PATCH /cs/ship-documents/{id} — status approved | in_active (+ rejection_reason, max 500). */
export function useReviewShipDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      documentId: number;
      status: "approved" | "in_active";
      rejectionReason?: string;
    }) =>
      apiFetchJson<ShipDocument>(`/cs/ship-documents/${vars.documentId}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: vars.status,
          ...(vars.status === "in_active" && vars.rejectionReason
            ? { rejection_reason: vars.rejectionReason.slice(0, 500) }
            : {}),
        }),
      }),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [SHIP_DOCUMENTS_REVIEW_KEY] });
      // Ship detail may show a "documents pending" state / price-request gate.
      qc.invalidateQueries({ queryKey: ["ship-detail"] });
    },
  });
}

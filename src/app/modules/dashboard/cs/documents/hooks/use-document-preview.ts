import { useCallback } from "react";
import api from "@/lib/api";

export function useDocumentPreview() {
  const getPreviewUrl = useCallback(
    async (documentId: number): Promise<string | null> => {
      const res = await api.getOrganizationDocumentPreview(documentId);
      return res?.presigned_url ?? null;
    },
    [],
  );
  return { getPreviewUrl };
}

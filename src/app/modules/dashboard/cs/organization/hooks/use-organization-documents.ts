import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import type { OrganizationDocumentsAllApiResponse } from "@/lib/api";

export type OrganizationDocument = {
  id: number;
  document_type: string;
  file_path: string;
  file_ext?: string;
  status?: string;
  created_at?: string;
  rejection_reason?: string | null;
};

export function useOrganizationDocuments(organizationId: number) {
  return useQuery<OrganizationDocument[]>({
    queryKey: ["organization-documents", organizationId],
    queryFn: async () => {
      const res = await apiRequest<OrganizationDocumentsAllApiResponse>(
        `/organization/documents/all?organization_id=${organizationId}`,
      );
      return (res.items ?? []) as OrganizationDocument[];
    },
    enabled: !!organizationId,
  });
}

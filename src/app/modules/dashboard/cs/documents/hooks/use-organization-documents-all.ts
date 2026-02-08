import { keepPreviousData, useQuery } from "@tanstack/react-query";
import api, { type OrganizationDocumentsAllApiResponse } from "@/lib/api";

export type DocumentFilters = {
  document_type?: string;
  status?: string;
  entity_type?: string;
  page?: number;
  per_page?: number;
};

export function useOrganizationDocumentsAll(
  organizationId: number | null,
  filters: DocumentFilters = {},
) {
  return useQuery<OrganizationDocumentsAllApiResponse>({
    queryKey: [
      "organization-documents-all",
      organizationId,
      filters.document_type,
      filters.status,
      filters.entity_type,
      filters.page,
      filters.per_page,
    ],
    queryFn: () =>
      api.getOrganizationDocumentsAll(organizationId, {
        document_type: filters.document_type,
        status: filters.status,
        entity_type: filters.entity_type,
        page: filters.page,
        per_page: filters.per_page ?? 20,
      }),
    enabled: true,
    placeholderData: keepPreviousData,
  });
}

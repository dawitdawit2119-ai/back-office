"use client";

import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import type { OrganizationDocumentsAllApiResponse } from "@/lib/api";

type OrganizationDocument = {
  id: number;
  document_type: string;
  status: string;
};

type Props = {
  organizationId: number;
};

export function OrganizationDocuments({ organizationId }: Props) {
  const {
    data: documents = [],
    isLoading,
    isError,
  } = useQuery<OrganizationDocument[]>({
    queryKey: ["cs-organization-documents", organizationId],
    queryFn: async () => {
      const res = await apiRequest<OrganizationDocumentsAllApiResponse>(
        `/organization/documents/all?organization_id=${organizationId}`,
      );
      return (res.items ?? []) as OrganizationDocument[];
    },
    enabled: !!organizationId,
  });

  const handleView = async (documentId: number) => {
    const res = await apiRequest<{
      presigned_url: string;
    }>(`/organization/documents/single/${documentId}`);

    if (res.presigned_url) {
      window.open(res.presigned_url, "_blank");
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Documents</h3>

      {/* Loading */}
      {isLoading && (
        <p className="text-sm text-muted-foreground">Loading documents…</p>
      )}

      {/* Error */}
      {isError && (
        <p className="text-sm text-destructive">Failed to load documents</p>
      )}

      {/* Empty state */}
      {!isLoading && !isError && documents.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No documents uploaded yet
        </p>
      )}

      {/* Documents list */}
      <ul className="space-y-2 text-sm">
        {documents.map((doc) => (
          <li
            key={doc.id}
            className="flex items-center justify-between border-b pb-1"
          >
            <div className="flex flex-col">
              <span className="capitalize">
                {doc.document_type.replaceAll("_", " ").toLowerCase()}
              </span>
              <span className="text-xs text-muted-foreground">
                Status: {doc.status}
              </span>
            </div>

            <button
              onClick={() => handleView(doc.id)}
              className="text-green-600 hover:underline"
            >
              View
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

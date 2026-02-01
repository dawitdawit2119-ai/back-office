"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { apiRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";



type OrganizationDocument = {
  id: number;
  document_type: string;
  file_path: string;
  file_ext: string;
  status: string;
  created_at?: string;
};

type Props = {
  organizationId: number;
};


export function OrganizationDocuments({ organizationId }: Props) {
  const qc = useQueryClient();


  const {
    data: documents = [],
    isLoading,
    error,
  } = useQuery<OrganizationDocument[]>({
    queryKey: ["organization-documents", organizationId],
    queryFn: () =>
      apiRequest<OrganizationDocument[]>(
        `/organization/${organizationId}/documents`,
      ),
  });


  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) =>
      apiRequest("/organization/documents", {
        method: "POST",
        body: formData,
      }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["organization-documents", organizationId],
      });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Documents</h3>

        {/* Upload button */}
        <label>
          <Input
            type="file"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;

              const fd = new FormData();
              fd.append("file", file);
              fd.append("document_type", "OTHER");

              uploadMutation.mutate(fd);
            }}
          />

          <Button size="sm" disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? "Uploading..." : "Upload Document"}
          </Button>
        </label>
      </div>

      {/* Loading */}
      {isLoading && (
        <p className="text-sm text-muted-foreground">
          Loading documents…
        </p>
      )}

      {/* Error */}
      {error && (
        <p className="text-sm text-destructive">
          Failed to load documents
        </p>
      )}

      {/* Empty */}
      {!isLoading && documents.length === 0 && (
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
            <span className="capitalize">
              {doc.document_type.replaceAll("_", " ").toLowerCase()}
            </span>

            <a
              href={doc.file_path}
              target="_blank"
              rel="noopener noreferrer"
              className="text-green-600 hover:underline"
            >
              View
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

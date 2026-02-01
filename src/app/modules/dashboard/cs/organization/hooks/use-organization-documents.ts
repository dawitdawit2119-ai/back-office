import { useMutation, useQuery } from "@tanstack/react-query";
import {
  fetchOrganizationDocuments,
  uploadOrganizationDocument,
  deleteOrganizationDocument,
} from "../server/actions";

export function useOrganizationDocuments() {
  return useQuery({
    queryKey: ["organization-documents"],
    queryFn: fetchOrganizationDocuments,
  });
}

export function useUploadOrganizationDocument() {
  return useMutation({
    mutationFn: ({
      document_type,
      file,
    }: {
      document_type: any;
      file: File;
    }) => uploadOrganizationDocument(document_type, file),
  });
}

export function useDeleteOrganizationDocument() {
  return useMutation({
    mutationFn: deleteOrganizationDocument,
  });
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function useUpdateDocumentStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      documentId,
      status,
      rejectionReason,
    }: {
      documentId: number;
      status: "approved" | "pending" | "in_active";
      rejectionReason?: string;
    }) =>
      api.updateOrganizationDocumentStatus(documentId, {
        status,
        ...(status === "in_active" && rejectionReason
          ? { rejection_reason: rejectionReason }
          : {}),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["organization-documents-all"],
      });
      // KYC review queue shows the same organization documents.
      queryClient.invalidateQueries({ queryKey: ["cs-onboarding"] });
      const messages: Record<string, string> = {
        approved: "Document approved successfully",
        pending: "Document set to pending",
        in_active: "Document set as inactive",
      };
      toast.success(messages[variables.status] ?? "Status updated");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update document status");
    },
  });
}

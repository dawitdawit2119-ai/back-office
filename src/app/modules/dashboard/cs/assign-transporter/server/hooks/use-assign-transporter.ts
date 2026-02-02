import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { assignTransporter } from "../api";
import { AssignmentRequest } from "../types";
import { toast } from "sonner";

function getAssignErrorMessage(error: Error): string {
  if (
    error instanceof ApiError &&
    error.data &&
    typeof error.data === "object"
  ) {
    const data = error.data as {
      code?: string;
      message?: string;
      detail?: string | { message?: string };
    };
    const detailStr =
      typeof data.detail === "string"
        ? data.detail
        : data.detail &&
            typeof data.detail === "object" &&
            "message" in data.detail
          ? (data.detail as { message?: string }).message
          : null;
    if (data.code === "INVALID_CONTAINER_SIZE") {
      return (
        data.message || detailStr || "For two containers, both must be 20 ft."
      );
    }
    const msg = data.message ?? detailStr;
    if (msg) return msg;
  }
  return error.message || "An error occurred while assigning transporter";
}

export const useAssignTransporter = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AssignmentRequest) => assignTransporter(data),
    onSuccess: (response, variables) => {
      if (response.status) {
        toast.success(response.message || "Transporter assigned successfully");
        // Invalidate relevant queries to refresh data
        queryClient.invalidateQueries({
          queryKey: ["ship-containers", variables.ship_id],
        });
        queryClient.invalidateQueries({ queryKey: ["ship-items"] });
        // Also maybe invalidate ship detail if status changes
        queryClient.invalidateQueries({
          queryKey: ["ship-detail", variables.ship_id],
        });
      } else {
        toast.error(response.message || "Failed to assign transporter");
      }
    },
    onError: (error: Error) => {
      toast.error(getAssignErrorMessage(error));
    },
  });
};

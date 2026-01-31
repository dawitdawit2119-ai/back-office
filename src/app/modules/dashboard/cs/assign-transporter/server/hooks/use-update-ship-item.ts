import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateShipItem } from "../api";
import type { ShipItemUpdateRequest } from "../types";
import { toast } from "sonner";

export const useUpdateShipItem = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      shipItemId,
      data,
    }: {
      shipItemId: number;
      data: ShipItemUpdateRequest;
    }) => updateShipItem(shipItemId, data),
    onSuccess: (response) => {
      if (response.status) {
        toast.success(
          response.success_message || "Assignment updated successfully",
        );
        queryClient.invalidateQueries({ queryKey: ["ship-items"] });
      } else {
        toast.error(response.error_message || "Failed to update assignment");
      }
    },
    onError: (error: Error) => {
      toast.error(
        error.message || "An error occurred while updating assignment",
      );
    },
  });
};

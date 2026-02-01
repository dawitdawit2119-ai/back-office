import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteShipItem } from "../api";
import { toast } from "sonner";

export const useDeleteShipItem = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (shipItemId: number) => deleteShipItem(shipItemId),
    onSuccess: () => {
      toast.success("Assignment removed successfully");
      queryClient.invalidateQueries({ queryKey: ["ship-items"] });
      queryClient.invalidateQueries({ queryKey: ["ship-containers"] });
    },
    onError: (error: Error) => {
      toast.error(
        error.message || "An error occurred while removing assignment",
      );
    },
  });
};

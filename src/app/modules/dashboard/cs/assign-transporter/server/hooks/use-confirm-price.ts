import { useMutation, useQueryClient } from "@tanstack/react-query";
import { confirmShipPrice } from "../api";
import { toast } from "sonner";

export function useConfirmPrice() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (shipId: string | number) => confirmShipPrice(shipId),
        onSuccess: (data, shipId) => {
            toast.success(data.message || "Price confirmed successfully");
            // Invalidate ship detail query to refresh the data
            queryClient.invalidateQueries({ queryKey: ["ship-detail", shipId] });
        },
        onError: (error: unknown) => {
            toast.error(error instanceof Error ? error.message : "Failed to confirm price");
        },
    });
}

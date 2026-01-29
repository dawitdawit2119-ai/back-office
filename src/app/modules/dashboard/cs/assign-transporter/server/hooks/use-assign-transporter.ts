import { useMutation, useQueryClient } from "@tanstack/react-query";
import { assignTransporter } from "../api";
import { AssignmentRequest, AssignmentResponse } from "../types";
import { toast } from "sonner";

export const useAssignTransporter = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: AssignmentRequest) => assignTransporter(data),
        onSuccess: (response, variables) => {
            if (response.status) {
                toast.success(response.message || "Transporter assigned successfully");
                // Invalidate relevant queries to refresh data
                queryClient.invalidateQueries({ queryKey: ["ship-containers", variables.ship_id] });
                queryClient.invalidateQueries({ queryKey: ["ship-items", variables.ship_id] }); // If we had this query
                // Also maybe invalidate ship detail if status changes
                queryClient.invalidateQueries({ queryKey: ["ship-detail", variables.ship_id] });
            } else {
                toast.error(response.message || "Failed to assign transporter");
            }
        },
        onError: (error: unknown) => {
            toast.error(error instanceof Error ? error.message : "An error occurred while assigning transporter");
        },
    });
};

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useCreateOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      type: "shipper" | "transporter";
      name: string;
      email?: string;
      phone?: string;
    }) => api.createOrganization(data),

    onSuccess: () => {
      // refresh organization list
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
    },
  });
}

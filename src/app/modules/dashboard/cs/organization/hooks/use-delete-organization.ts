import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";

export function useDeleteOrganization() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      apiRequest(`/organization/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["organizations"] });
    },
  });
}

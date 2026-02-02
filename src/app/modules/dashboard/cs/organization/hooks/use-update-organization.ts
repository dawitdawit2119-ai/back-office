import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import type { OrganizationType } from "./use-organizations";

export function useUpdateOrganization() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      id: number;
      data: Partial<{
        type: OrganizationType;
        name: string;
        email: string;
        phone: string;
      }>;
    }) =>
      apiRequest(`/organization/${payload.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload.data),
      }),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["organizations"] });
      qc.invalidateQueries({ queryKey: ["organization", variables.id] });
    },
  });
}

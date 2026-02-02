import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import type { OrganizationType } from "./use-organizations";

export function useCreateOrganization() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      type: OrganizationType;
      name: string;
      email?: string;
      phone?: string;
    }) =>
      apiRequest("/organization/", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["organizations"] });
    },
  });
}

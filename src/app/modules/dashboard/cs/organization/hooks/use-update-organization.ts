import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateOrganization } from "../server/actions";

export function useUpdateOrganization() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      updateOrganization(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["organizations"] });
    },
  });
}

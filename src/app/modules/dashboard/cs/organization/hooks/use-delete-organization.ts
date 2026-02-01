import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteOrganization } from "../server/actions";

export function useDeleteOrganization() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: deleteOrganization,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["organizations"] });
    },
  });
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { registerUser } from "../server/actions";
import { RegisterUserPayload } from "../server/types";

export function useRegisterUser(organizationId: number) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (data: RegisterUserPayload) =>
      registerUser(data),

    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["users", organizationId],
      });
    },
  });
}


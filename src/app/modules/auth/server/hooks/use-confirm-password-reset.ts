import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: ({
      code,
      new_password,
    }: {
      code: string;
      new_password: string;
    }) =>
      api.confirmPasswordReset(code, new_password),
  });
}

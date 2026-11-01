import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: ({
      email,
      code,
      new_password,
    }: {
      email: string;
      code: string;
      new_password: string;
    }) => api.confirmPasswordReset(email, code, new_password),
  });
}

import { ApiError, NETWORK_ERROR_CODE, retryAfterMinutes } from "@/lib/api";

type T = (key: string, opts?: Record<string, unknown>) => string;

/** Message for a failed password-reset request/confirm call (auth namespace keys). */
export function passwordResetErrorMessage(err: unknown, t: T): string {
  if (err instanceof ApiError) {
    if (err.code === NETWORK_ERROR_CODE) return t("error_network");
    if (err.status === 429) return t("error_too_many_attempts", { count: retryAfterMinutes(err) });
    if (err.status === 400) return t("reset_error_invalid_code");
    if (err.status === 422) return err.message || t("error_generic");
    if (err.status >= 500) return t("error_server");
    return err.message || t("error_generic");
  }
  return t("error_generic");
}

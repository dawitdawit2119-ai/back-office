import { ApiError } from "@/lib/api";

export interface ApiErrorInfo {
  status: number | null;
  code: string | null;
  message: string;
}

/**
 * Backend errors look like `{ error, code, status_code }` (CustomHTTPException),
 * `{ error, code: "VALIDATION_ERROR", fields }` (422) or legacy `{ detail }`.
 */
export function getApiErrorInfo(error: unknown, fallback = ""): ApiErrorInfo {
  if (error instanceof ApiError) {
    const data =
      error.data && typeof error.data === "object"
        ? (error.data as Record<string, unknown>)
        : {};
    let message = "";
    if (data.fields && typeof data.fields === "object") {
      const msgs = Object.values(data.fields as Record<string, unknown>)
        .filter((v): v is string => typeof v === "string" && v.length > 0)
        .map((m) => m.replace(/^Value error,\s*/i, ""));
      if (msgs.length) message = msgs.join(". ");
    }
    if (!message && typeof data.error === "string") message = data.error;
    if (!message && typeof data.detail === "string") message = data.detail;
    if (!message && typeof data.message === "string") message = data.message;
    if (!message) message = error.message;
    return {
      status: error.status,
      code: typeof data.code === "string" ? data.code : null,
      message: message || fallback,
    };
  }
  if (error instanceof Error) {
    return { status: null, code: null, message: error.message || fallback };
  }
  return { status: null, code: null, message: fallback };
}

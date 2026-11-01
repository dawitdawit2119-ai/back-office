import { UseFormReturn, FieldValues, Path } from "react-hook-form";
import { ApiError, retryAfterMinutes } from "./api";
import i18n from "./i18n";
import { toast } from "sonner";

/**
 * Extracts a human-readable error message from an API error response.
 */
function extractErrorMessage(error: ApiError): string {
  if (error.data && typeof error.data === "object") {
    const data = error.data as Record<string, unknown>;

    // Check { fields: { body: "Value error, ..." } } format first
    if (data.fields && typeof data.fields === "object") {
      const fields = data.fields as Record<string, unknown>;
      const messages = Object.values(fields)
        .filter((v): v is string => typeof v === "string" && v.length > 0)
        .map((msg) => msg.replace(/^Value error,\s*/i, ""));
      if (messages.length > 0) return messages.join(". ");
    }

    if (typeof data.detail === "string") return data.detail;
    if (typeof data.message === "string") return data.message;
    if (typeof data.error === "string") return data.error;
  }
  return error.message || "";
}

/**
 * Handles API errors by mapping field-specific validation errors to the form
 * or displaying a generic toast message.
 */
export function handleApiError<T extends FieldValues>(
  error: unknown,
  form?: UseFormReturn<T>,
  fallbackMessage: string = "An unexpected error occurred",
) {
  if (error instanceof ApiError) {
    const message = extractErrorMessage(error);

    // Handle 422/400 with { fields: { ... } } format (our backend)
    if (
      (error.status === 422 || error.status === 400) &&
      error.data &&
      typeof error.data === "object" &&
      "fields" in error.data &&
      form
    ) {
      const fields = (error.data as { fields: Record<string, unknown> }).fields;
      if (fields && typeof fields === "object") {
        const messages = Object.values(fields)
          .filter((v): v is string => typeof v === "string" && v.length > 0)
          .map((msg) => msg.replace(/^Value error,\s*/i, ""));
        if (messages.length > 0) {
          form.setError("root" as Path<T>, {
            type: "server",
            message: messages.join(". "),
          });
          return;
        }
      }
    }

    // Handle 422/400 with structured validation errors (array or object detail)
    if (
      (error.status === 422 || error.status === 400) &&
      error.data &&
      typeof error.data === "object" &&
      "detail" in error.data &&
      form
    ) {
      const detail = (error.data as { detail: unknown }).detail;

      if (Array.isArray(detail)) {
        // Handle FastAPI/Pydantic style validation errors:
        //   [{type, loc: ["body", "field"], msg: "...", ctx: {error: "..."}}]
        // Note: loc can be ["body"] (body-level) or ["body", "field_name"] (field-level)
        const rootMessages: string[] = [];

        detail.forEach(
          (err: {
            loc?: unknown[];
            msg?: string;
            message?: string;
            ctx?: { error?: string };
          }) => {
            // Prefer ctx.error (clean message), fall back to msg with prefix stripped
            const rawMsg =
              err.ctx?.error || err.msg || err.message || "Validation error";
            const cleanMsg = rawMsg.replace(/^Value error,\s*/i, "");

            // Determine the field name from loc
            // loc: ["body", "new_password"] → field = "new_password"
            // loc: ["body"] → field = "body" (not a real form field)
            const locField =
              Array.isArray(err.loc) && err.loc.length > 1
                ? String(err.loc[err.loc.length - 1])
                : undefined;

            if (locField) {
              // Set on the specific form field
              form.setError(locField as Path<T>, {
                type: "server",
                message: cleanMsg,
              });
            }

            // Always collect for root banner so the user sees it no matter what
            rootMessages.push(cleanMsg);
          },
        );

        // Show all messages in the root error banner
        if (rootMessages.length > 0) {
          form.setError("root" as Path<T>, {
            type: "server",
            message: rootMessages.join(". "),
          });
        }
        return;
      } else if (typeof detail === "object" && detail !== null) {
        // Handle generic object mapping: {field: "message"}
        Object.entries(detail).forEach(([key, value]) => {
          form.setError(key as Path<T>, {
            type: "server",
            message: String(value),
          });
        });
        return;
      } else if (typeof detail === "string") {
        // Handle plain string detail — set as root form error
        form.setError("root" as Path<T>, {
          type: "server",
          message: detail,
        });
        return;
      }
    }

    // Handle 422/400 without structured detail — show the message as root error
    if ((error.status === 422 || error.status === 400) && form) {
      form.setError("root" as Path<T>, {
        type: "server",
        message: message || "Validation failed. Please check your input.",
      });
      return;
    }

    // Network failure (authFetch rejects with status 0)
    if (error.status === 0) {
      const msg = message || i18n.t("auth.error_network");
      if (form) {
        form.setError("root" as Path<T>, { type: "server", message: msg });
        return;
      }
      toast.error(msg);
      return;
    }

    // Generic status based messages
    if (error.status === 401) {
      toast.error(i18n.t("auth.error_session_expired"));
      return;
    }

    // Handle 403 — forbidden / wrong current password
    if (error.status === 403) {
      if (form) {
        // Check if it's a password-related error
        const lowerMsg = message.toLowerCase();
        if (
          lowerMsg.includes("password") ||
          lowerMsg.includes("credential") ||
          lowerMsg.includes("incorrect") ||
          lowerMsg.includes("wrong") ||
          lowerMsg.includes("invalid")
        ) {
          form.setError("current_password" as Path<T>, {
            type: "server",
            message: message || "Current password is incorrect",
          });
          return;
        }
        // Generic 403 with form — show as root error
        form.setError("root" as Path<T>, {
          type: "server",
          message:
            message || "You don't have permission to perform this action.",
        });
        return;
      }
      toast.error(
        message || "You don't have permission to perform this action.",
      );
      return;
    }

    // Handle 409 — conflict
    if (error.status === 409) {
      if (form) {
        form.setError("root" as Path<T>, {
          type: "server",
          message: message || "A conflict occurred. Please try again.",
        });
        return;
      }
      toast.error(message || "A conflict occurred. Please try again.");
      return;
    }

    // Handle 429 — rate limiting
    if (error.status === 429) {
      const msg = i18n.t("auth.error_too_many_attempts", {
        count: retryAfterMinutes(error),
      });
      if (form) {
        form.setError("root" as Path<T>, { type: "server", message: msg });
        return;
      }
      toast.error(msg);
      return;
    }

    // Handle 5xx — server errors
    if (error.status >= 500) {
      const msg = "Something went wrong on our end. Please try again later.";
      if (form) {
        form.setError("root" as Path<T>, { type: "server", message: msg });
        return;
      }
      toast.error(msg);
      return;
    }

    // Fallback: set as root form error if form is available, otherwise toast
    if (form && message) {
      form.setError("root" as Path<T>, {
        type: "server",
        message,
      });
      return;
    }

    toast.error(message || fallbackMessage);
  } else if (error instanceof Error) {
    // Network errors, timeouts, etc.
    const msg = error.message.includes("fetch")
      ? i18n.t("auth.error_network")
      : error.message || fallbackMessage;

    if (form) {
      form.setError("root" as Path<T>, { type: "server", message: msg });
      return;
    }
    toast.error(msg);
  } else {
    if (form) {
      form.setError("root" as Path<T>, {
        type: "server",
        message: fallbackMessage,
      });
      return;
    }
    toast.error(fallbackMessage);
  }
}

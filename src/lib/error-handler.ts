import { UseFormReturn, FieldValues, Path } from "react-hook-form";
import { ApiError } from "./api";
import { toast } from "sonner";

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
    // Handle 422 Unprocessable Entity (typical for validation errors)
    if (
      (error.status === 422 || error.status === 400) &&
      error.data &&
      typeof error.data === "object" &&
      "detail" in error.data &&
      form
    ) {
      const detail = (error.data as { detail: unknown }).detail;

      if (Array.isArray(detail)) {
        // Handle FastAPI/Pydantic style validation errors: [{loc: ['body', 'field'], msg: '...'}]
        detail.forEach((err: { loc?: unknown[]; msg?: string }) => {
          const field = Array.isArray(err.loc)
            ? (err.loc[err.loc.length - 1] as Path<T>)
            : ("root" as Path<T>);
          form.setError(field, {
            type: "server",
            message: err.msg || "Validation error",
          });
        });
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
      }
    }

    // Generic status based messages
    if (error.status === 401) {
      toast.error("Session expired. Please sign in again.");
      return;
    }

    if (error.status === 403 && !error.message) {
      toast.error("You don't have permission to perform this action.");
      return;
    }

    // Special handling for 403 password errors in forms
    if (
      error.status === 403 &&
      form &&
      error.message?.toLowerCase().includes("password")
    ) {
      // Most "Change Password" forms have a current_password field
      const field = "current_password" as Path<T>;
      form.setError(field, {
        type: "server",
        message: error.message,
      });
      return;
    }

    // Show the error message from the API
    if (
      error.status === 422 &&
      error.data &&
      typeof error.data === "object" &&
      "detail" in error.data &&
      Array.isArray(error.data.detail)
    ) {
      const messages = error.data.detail
        .map((err: { loc?: unknown[]; msg?: string }) => {
          const field = Array.isArray(err.loc)
            ? err.loc[err.loc.length - 1]
            : "field";
          return `${field}: ${err.msg || "invalid value"}`;
        })
        .join(", ");
      toast.error(`Validation Error: ${messages}`);
      return;
    }

    toast.error(error.message || fallbackMessage);
  } else if (error instanceof Error) {
    toast.error(error.message || fallbackMessage);
  } else {
    toast.error(fallbackMessage);
  }
}

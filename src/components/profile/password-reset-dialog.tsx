"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "@/components/ui/sonner";
import {
  PasswordResetSchema,
  type PasswordResetFormValues,
} from "@/lib/zod/auth/password-reset.schema";
import i18n from "@/lib/i18n";

interface PasswordResetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

/**
 * Extract a clean, human-readable error message from the API response body.
 *
 * Handles these response shapes:
 *   { error, code, fields: { body: "Value error, …" } }   ← our backend
 *   { "detail": "some string" }
 *   { "detail": [{ loc, msg, ctx, type }] }                ← Pydantic v2
 *   { "detail": { field: "message" } }
 *   { "message": "..." }
 */
function extractApiErrorMessage(body: Record<string, unknown>): string {
  // 1. Our backend format: { fields: { body: "Value error, …", ... } }
  if (
    body.fields &&
    typeof body.fields === "object" &&
    !Array.isArray(body.fields)
  ) {
    const fields = body.fields as Record<string, unknown>;
    const messages = Object.values(fields)
      .filter((v): v is string => typeof v === "string" && v.length > 0)
      .map((msg) => msg.replace(/^Value error,\s*/i, ""));
    if (messages.length > 0) return messages.join(". ");
  }

  const detail = body.detail;

  // 2. Plain string detail
  if (typeof detail === "string" && detail) {
    return detail;
  }

  // 3. Pydantic validation array: [{ loc, msg, ctx: { error } }]
  if (Array.isArray(detail) && detail.length > 0) {
    const messages: string[] = [];
    for (const err of detail) {
      let msg: string | undefined;
      if (err && typeof err === "object") {
        if (
          err.ctx &&
          typeof err.ctx === "object" &&
          typeof err.ctx.error === "string"
        ) {
          msg = err.ctx.error;
        } else if (typeof err.msg === "string") {
          msg = err.msg.replace(/^Value error,\s*/i, "");
        } else if (typeof err.message === "string") {
          msg = err.message;
        }
      }
      if (msg) messages.push(msg);
    }
    if (messages.length > 0) return messages.join(". ");
  }

  // 4. Object detail: { field: "message" }
  if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    const messages = Object.values(detail as Record<string, unknown>)
      .filter((v): v is string => typeof v === "string")
      .map((msg) => msg.replace(/^Value error,\s*/i, ""));
    if (messages.length > 0) return messages.join(". ");
  }

  // 5. Top-level message or error string
  if (typeof body.message === "string" && body.message) {
    return body.message;
  }
  if (typeof body.error === "string" && body.error) {
    return body.error;
  }

  return "";
}

export function PasswordResetDialog({
  open,
  onOpenChange,
}: PasswordResetDialogProps) {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<PasswordResetFormValues>({
    resolver: zodResolver(PasswordResetSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const rootError = form.formState.errors.root;

  async function onSubmit(data: PasswordResetFormValues) {
    // Clear previous errors before submitting
    form.clearErrors();

    try {
      const token = sessionStorage.getItem("access_token");

      if (!token) {
        form.setError("root", {
          type: "server",
          message: "Your session has expired. Please log in again.",
        });
        return;
      }

      const response = await fetch(`${API_BASE}/auth/password-reset`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept-Language": i18n.language || "en",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: data.current_password,
          new_password: data.new_password,
        }),
      });

      // Parse JSON body — default to empty object if not parseable
      let body: Record<string, unknown> = {};
      try {
        body = await response.json();
      } catch {
        // not JSON
      }

      if (!response.ok) {
        // Extract the real error message from the API response
        const errorMessage = extractApiErrorMessage(body);

        // Log for debugging (use warn to avoid Next.js error overlay)
        console.warn("[ChangePassword] API error:", response.status, body);

        // Decide where to show the error
        if (response.status === 401) {
          form.setError("root", {
            type: "server",
            message: "Your session has expired. Please log in again.",
          });
        } else if (response.status === 403) {
          // Wrong current password
          form.setError("current_password", {
            type: "server",
            message: errorMessage || "Current password is incorrect.",
          });
        } else {
          // 422, 400, 500, or anything else → show in banner
          form.setError("root", {
            type: "server",
            message:
              errorMessage || "Password change failed. Please try again.",
          });
        }
        return;
      }

      toast.success("Password changed successfully");
      form.reset();
      onOpenChange(false);
    } catch {
      // Network error or unexpected failure
      form.setError("root", {
        type: "server",
        message: "Network error. Please check your connection and try again.",
      });
    }
  }

  const handleClose = () => {
    form.reset();
    form.clearErrors();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-brand-primary" />
            Change Password
          </DialogTitle>
          <DialogDescription>
            Enter your current password and choose a new password.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Root-level error banner */}
            {rootError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{rootError.message}</AlertDescription>
              </Alert>
            )}

            {/* Current Password */}
            <FormField
              control={form.control}
              name="current_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel
                    required
                    className="text-xs font-semibold uppercase tracking-wider text-gray-500"
                  >
                    Current Password
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                      <Input
                        type={showCurrentPassword ? "text" : "password"}
                        placeholder="Enter current password"
                        {...field}
                        className="pl-9 pr-10 h-11 border border-gray-200 focus-visible:border-brand-secondary focus-visible:ring-1 focus-visible:ring-brand-secondary focus-visible:ring-offset-0"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() =>
                          setShowCurrentPassword(!showCurrentPassword)
                        }
                        tabIndex={-1}
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4 text-gray-400 hover:text-brand-primary" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400 hover:text-brand-primary" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            {/* New Password */}
            <FormField
              control={form.control}
              name="new_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel
                    required
                    className="text-xs font-semibold uppercase tracking-wider text-gray-500"
                  >
                    New Password
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                      <Input
                        type={showNewPassword ? "text" : "password"}
                        placeholder="Enter new password"
                        {...field}
                        className="pl-9 pr-10 h-11 border border-gray-200 focus-visible:border-brand-secondary focus-visible:ring-1 focus-visible:ring-brand-secondary focus-visible:ring-offset-0"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        tabIndex={-1}
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4 text-gray-400 hover:text-brand-primary" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400 hover:text-brand-primary" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Password must be at least 8 characters long.
                  </p>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            {/* Confirm Password */}
            <FormField
              control={form.control}
              name="confirm_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel
                    required
                    className="text-xs font-semibold uppercase tracking-wider text-gray-500"
                  >
                    Confirm New Password
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                      <Input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm new password"
                        {...field}
                        className="pl-9 pr-10 h-11 border border-gray-200 focus-visible:border-brand-secondary focus-visible:ring-1 focus-visible:ring-brand-secondary focus-visible:ring-offset-0"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4 text-gray-400 hover:text-brand-primary" />
                        ) : (
                          <Eye className="h-4 w-4 text-gray-400 hover:text-brand-primary" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={form.formState.isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="bg-brand-primary hover:bg-brand-secondary text-white"
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

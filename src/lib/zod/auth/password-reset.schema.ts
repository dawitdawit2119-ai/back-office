import { z } from "zod";

/**
 * Password Reset Schema
 * Validates the password reset form for authenticated users
 */
export const PasswordResetSchema = z
  .object({
    current_password: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    confirm_password: z
      .string()
      .min(8, "Password must be at least 8 characters"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords don't match",
    path: ["confirm_password"],
  })
  .refine((data) => data.current_password !== data.new_password, {
    message: "New password must be different from current password",
    path: ["new_password"],
  });

export type PasswordResetFormValues = z.infer<typeof PasswordResetSchema>;

/**
 * Password Reset Request Schema (for API)
 * Only includes fields sent to the API
 */
export const PasswordResetRequestSchema = z.object({
  current_password: z.string().min(8),
  new_password: z.string().min(8),
});

export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

/**
 * Password Reset Response Schema
 */
export const PasswordResetResponseSchema = z.object({
  message: z.string(),
});

export type PasswordResetResponse = z.infer<typeof PasswordResetResponseSchema>;

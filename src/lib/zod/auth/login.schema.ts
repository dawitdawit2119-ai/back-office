import { z } from "zod";
import { AdminAppRoleSchema } from "../common";


export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: AdminAppRoleSchema,
});

export const LoginResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  token_type: z.literal("bearer"),
  expires_in: z.number(),
  role: AdminAppRoleSchema,
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

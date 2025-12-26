import { z } from "zod";

export const ApiErrorSchema = z.object({
  error: z.string(),
  code: z.string(),
  status_code: z.number(),
});

export type ApiError = z.infer<typeof ApiErrorSchema>;

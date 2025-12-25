import { z } from "zod";

export const StatusSchema = z.enum([
  "active",
  "inactive",
]);

export type Status = z.infer<typeof StatusSchema>;

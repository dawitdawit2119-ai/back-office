import { z } from "zod";

export const AdminAppRoleSchema = z.enum([
  "admin",
  "cs",
]);

export type AdminAppRole = z.infer<typeof AdminAppRoleSchema>;

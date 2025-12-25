import { z } from "zod";
import { UserSchema } from "./user.schema";

export const UserListSchema = z.array(UserSchema);

export type UserList = z.infer<typeof UserListSchema>;

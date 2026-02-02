import { apiRequest } from "@/lib/api";

export type User = {
  id: number;
  username: string;
  email: string;
  user_type: string;
  organization_id: number | null;
  created_at: string;
};

export function listUsers() {
  return apiRequest<User[]>("/user/list");
}

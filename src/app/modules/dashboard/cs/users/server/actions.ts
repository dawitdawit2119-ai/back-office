import { apiRequest } from "@/lib/api";

/**
 * Backend-accepted user types (confirmed by 422 response):
 * 'admin' | 'cs' | 'shipper' | 'transporter' | 'backoffice'
 */
export type UserTypeApi =
  | "admin"
  | "cs"
  | "shipper"
  | "transporter"
  | "backoffice";

export type RegisterUserPayload = {
  username: string;
  password: string;
  email: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  user_type: UserTypeApi;
  organization_id?: number | null;
};

export function registerUser(payload: RegisterUserPayload) {
  return apiRequest("/user/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

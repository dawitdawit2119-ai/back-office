import { apiRequest } from "@/lib/api";

export type RegisterUserPayload = {
  username: string;
  password: string;
  email: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  user_type: "admin" | "customer_support" | "shipper" | "transporter";
  organization_id?: number | null;
};

export function registerUser(payload: RegisterUserPayload) {
  return apiRequest("/user/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

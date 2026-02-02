// src/app/modules/dashboard/cs/users/server/types.ts

export type UserType =
  | "admin"
  | "customer_support"
  | "shipper"
  | "transporter";

export type UserStatus = "active" | "inactive";

export type User = {
  id: number;
  username: string;
  email: string;
  user_type: UserType;
  organization_id: number | null;
  created_at: string;
};

export type RegisterUserPayload = {
  username: string;
  password: string;
  email: string;

  phone?: string;
  first_name?: string;
  last_name?: string;

  user_type: "shipper" | "transporter";
  organization_id: number;
};

export type RegisterUserResponse = {
  id: number;
  username: string;
  email: string;
  user_type: UserType;
  organization_id: number | null;
  created_at: string;
};

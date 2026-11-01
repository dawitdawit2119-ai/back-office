export type UserType =
  | "admin"
  | "cs"
  | "shipper"
  | "transporter"
  | "backoffice"
  | "clearing_agent";

export type UserStatus = "active" | "inactive" | "in_active";

export type User = {
  id: number;
  username: string;
  email: string;
  phone: string | null;
  first_name: string | null;
  last_name: string | null;
  user_type: UserType;
  status: UserStatus;
  organization_id: number | null;
  created_at: string;
  updated_at: string;
};

/* ---------------- Register ---------------- */

export type RegisterUserPayload = {
  username: string;
  password: string;
  email: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  user_type: UserType;
  organization_id?: number | null;
};

export type RegisterUserResponse = User;

/* ---------------- List ---------------- */

export type UsersListResponse = {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: User[];
};

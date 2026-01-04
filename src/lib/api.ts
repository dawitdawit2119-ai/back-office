
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL!;

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_BASE_URL is not defined");
}

interface RequestOptions extends RequestInit {
  requireAuth?: boolean;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { requireAuth = true, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };


  if (requireAuth) {
    const token = localStorage.getItem("token");
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const url = `${API_BASE_URL}${endpoint}`;

  let response: Response;

  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
    });
  } catch (error) {
    throw new Error(
      `Network error: ${error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }

  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");

  if (!response.ok) {
    const errorBody = isJson ? await response.json() : null;
    const message =
      errorBody?.detail ||
      errorBody?.message ||
      response.statusText ||
      "Request failed";

    throw new ApiError(response.status, response.statusText, message);
  }

  return isJson ? (await response.json()) : ({} as T);
}


export const api = {

  login: (
    email: string,
    password: string,
    role: "ADMIN" | "CS"
  ) =>
    apiRequest<{
      access_token: string;
      refresh_token: string;
      token_type: "bearer";
      expires_in: number;
      role: string;
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, role }),
      requireAuth: false,
    }),

  logout: () =>
    apiRequest("/auth/logout", {
      method: "POST",
    }),

  me: () =>
    apiRequest<{
      user_id: string;
      role: string;
    }>("/auth/me"),

  refresh: (refreshToken: string) =>
    apiRequest<{
      access_token: string;
      token_type: "bearer";
      expires_in: number;
      role: string;
    }>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
      requireAuth: false,
    }),

  /**
   * Reset password for authenticated user
   * @param currentPassword - User's current password
   * @param newPassword - User's new password
   */
  resetPassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ message: string }>("/auth/password-reset", {
      method: "POST",
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    }),

  getUsers: (role?: string) => {
    const qs = role ? `?role=${role}` : "";
    return apiRequest(`/user${qs}`);
  },

  getUserById: (id: string) =>
    apiRequest(`/user/${id}`),

  createUser: (data: Record<string, unknown>) =>
    apiRequest("/user", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateUser: (id: string, data: Record<string, unknown>) =>
    apiRequest(`/user/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),


  getOrganizations: () =>
    apiRequest("/organization"),

  getTrucks: () =>
    apiRequest("/truck"),
};

export default api;

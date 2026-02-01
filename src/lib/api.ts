// src/lib/api.ts

/* -------------------------------------------------------------------------- */
/*                               API BASE URL                                 */
/* -------------------------------------------------------------------------- */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!API_BASE_URL) {
  throw new Error(
    "NEXT_PUBLIC_API_BASE_URL is not defined. Please set it in .env.local",
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Errors                                   */
/* -------------------------------------------------------------------------- */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/* -------------------------------------------------------------------------- */
/*                               Request Options                               */
/* -------------------------------------------------------------------------- */

interface RequestOptions extends RequestInit {
  /**
   * Whether this endpoint requires authentication.
   * login / refresh / reset password = false
   */
  requireAuth?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                             Auth Token Helpers                              */
/* -------------------------------------------------------------------------- */

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("access_token");
}

async function logout() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("wetruck_user");
    sessionStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    if (!window.location.pathname.includes("/sign-in")) {
      window.location.href = "/sign-in";
    }
  }
}

async function tryRefreshToken(): Promise<boolean> {
  try {
    const refreshToken =
      typeof window !== "undefined"
        ? localStorage.getItem("refresh_token")
        : null;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (refreshToken) {
      headers["Authorization"] = `Bearer ${refreshToken}`;
    }

    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers,
      credentials: "include",
    });

    if (!res.ok) return false;

    const data = await res.json();
    if (data?.access_token && typeof window !== "undefined") {
      sessionStorage.setItem("access_token", data.access_token);
    }

    return true;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/*                               Core Request                                  */
/* -------------------------------------------------------------------------- */

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
  isRetry = false,
): Promise<T> {
  const { requireAuth = true, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    ...(fetchOptions.headers as Record<string, string>),
  };

  // IMPORTANT: do NOT set JSON header for FormData
  if (!(fetchOptions.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (requireAuth) {
    const token = getAccessToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  if (process.env.NODE_ENV === "development") {
    console.log(
      `🚀 [API] ${fetchOptions.method || "GET"} ${endpoint}`,
    );
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
    credentials: "include",
  });

  // Handle expired session
  if (response.status === 401 && requireAuth && !isRetry) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return apiRequest<T>(endpoint, options, true);
    }
    await logout();
    throw new ApiError(401, "Session expired");
  }

  if (response.status === 204) {
    return null as T;
  }

  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");
  const body = isJson ? await response.json() : null;

  if (!response.ok) {
    let message = body?.detail || body?.message || "Request failed";

    if (Array.isArray(body?.detail)) {
      message = body.detail
        .map((e: { loc?: string[]; msg?: string }) =>
          `${e.loc?.[e.loc.length - 1]}: ${e.msg}`,
        )
        .join(", ");
    }

    throw new ApiError(response.status, message, body);
  }

  return body as T;
}

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

export type OrganizationType =
  | "shipper"
  | "transporter"
  | "backoffice";

export type Organization = {
  id: number;
  name: string | null;
  type: OrganizationType;
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
  deleted: boolean;
};

export type OrganizationListResponse = {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: Organization[];
};

/* -------------------------------------------------------------------------- */
/*                                    API                                     */
/* -------------------------------------------------------------------------- */

export const api = {
  /* -------------------------------- Auth -------------------------------- */

  login: (
    email: string,
    password: string,
    role: "ADMIN" | "CS",
    captchaId?: string,
    captchaSolution?: string,
  ) =>
    apiRequest("/auth/login", {
      method: "POST",
      requireAuth: false,
      body: JSON.stringify({
        email,
        password,
        role,
        captcha_id: captchaId,
        captcha_solution: captchaSolution,
      }),
    }),

  logout: () =>
    apiRequest("/auth/logout", { method: "POST" }),

  me: () =>
    apiRequest<{ user_id: string; role: string }>("/auth/me"),

  /* -------------------------------- Users -------------------------------- */

  getUsers: (role?: string) =>
    apiRequest(`/user${role ? `?role=${role}` : ""}`),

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

  /* ----------------------------- Organizations ----------------------------- */

  getOrganizations: (params?: { page?: number; per_page?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.append("page", String(params.page));
    if (params?.per_page) qs.append("per_page", String(params.per_page));

    return apiRequest<OrganizationListResponse>(
      `/organization/${qs.toString() ? `?${qs}` : ""}`,
    );
  },

  getOrganizationById: (id: number) =>
    apiRequest<Organization>(`/organization/${id}`),

  createOrganization: (data: {
    type: OrganizationType;
    name: string;
    email?: string;
    phone?: string;
  }) =>
    apiRequest("/organization/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateOrganization: (
    id: number,
    data: Partial<{
      type: OrganizationType;
      name: string;
      email: string;
      phone: string;
    }>,
  ) =>
    apiRequest(`/organization/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteOrganization: (id: number) =>
    apiRequest(`/organization/${id}`, {
      method: "DELETE",
    }),

  /* -------------------------- Organization Documents ----------------------- */

  uploadOrganizationDocument: (formData: FormData) =>
    apiRequest("/organization/documents", {
      method: "POST",
      body: formData,
    }),

  listOrganizationDocuments: () =>
    apiRequest<any[]>("/organization/documents/list"),

  deleteOrganizationDocument: (documentId: number) =>
    apiRequest(`/organization/documents/${documentId}/delete`, {
      method: "DELETE",
    }),
};

export default api;

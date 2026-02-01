// Get API base URL from environment variable, with fallback for development
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? (() => {
      console.warn(
        "⚠️ NEXT_PUBLIC_API_BASE_URL is not defined. Using default: http://localhost:8000\n" +
        "Please create a .env.local file with:\n" +
        "NEXT_PUBLIC_API_BASE_URL=http://localhost:8000",
      );
      return "http://localhost:8000";
    })()
    : (() => {
      throw new Error(
        "NEXT_PUBLIC_API_BASE_URL is not defined. Please set this environment variable.",
      );
    })());

/* -------------------------------- Types -------------------------------- */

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

interface RequestOptions extends RequestInit {
  /**
   * Whether this endpoint requires authentication.
   * Forgot/reset password, login, refresh = false
   */
  requireAuth?: boolean;
}

/* ----------------------------- Auth helpers ----------------------------- */

async function logout() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("wetruck_user");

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

    // Include refresh token in header if available
    if (refreshToken) {
      headers["Authorization"] = `Bearer ${refreshToken}`;
    }

    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers,
    });

    if (res.ok) {
      // If the response includes a new access token, store it
      const data = await res.json();
      if (data.access_token && typeof window !== "undefined") {
        sessionStorage.setItem("access_token", data.access_token);
      }
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/* ----------------------------- Token helpers ----------------------------- */

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("access_token");
}

/* ------------------------------ Core request ----------------------------- */

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
  isRetry = false,
): Promise<T> {
  const { requireAuth = true, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };

  // Add Authorization header if we have a token and auth is required
  if (requireAuth) {
    const token = getAccessToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  // Logging in development
  if (process.env.NODE_ENV === "development") {
    console.log(
      `🚀 [API Request] ${fetchOptions.method || "GET"} ${endpoint}`,
      {
        headers,
        body: fetchOptions.body
          ? JSON.parse(fetchOptions.body as string)
          : null,
      },
    );
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
    credentials: "include", // Also include cookies as fallback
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

  // 204 No Content has no body
  if (response.status === 204) {
    return null as T;
  }

  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");
  const body = isJson ? await response.json() : null;

  if (!response.ok) {
    let errorMessage = body?.detail || body?.message || "Request failed";

    // If detail is an array (FastAPI validation error), format it into a readable string
    if (Array.isArray(body?.detail)) {
      errorMessage = body.detail
        .map((err: { loc?: unknown[]; msg?: string }) => {
          const field = Array.isArray(err.loc)
            ? err.loc[err.loc.length - 1]
            : "field";
          return `${field}: ${err.msg || "invalid value"}`;
        })
        .join(", ");
    } else if (typeof body?.detail === "string") {
      errorMessage = body.detail;
    }

    throw new ApiError(response.status, errorMessage, body);
  }

  // Logging in development
  if (process.env.NODE_ENV === "development") {
    console.log(`✅ [API Response] ${response.status} ${endpoint}`, body);
  }

  return body as T;
}

/* -------------------------------- API -------------------------------- */

export const api = {
  /* ------------------------------ Auth ------------------------------ */

  login: (
    email: string,
    password: string,
    role: "ADMIN" | "CS",
    captchaId?: string,
    captchaSolution?: string,
  ) =>
    apiRequest<{
      expires_in: number;
      role: string;
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
        role,
        captcha_id: captchaId,
        captcha_solution: captchaSolution,
      }),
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

  /* ------------------------- Forgot / Reset Password ------------------------- */

  requestPasswordReset: (email: string) =>
    apiRequest<{ message: string }>("/auth/password-reset/request", {
      method: "POST",
      body: JSON.stringify({ email }),
      requireAuth: false,
    }),

  confirmPasswordReset: (code: string, new_password: string) =>
    apiRequest<{ message: string }>("/auth/password-reset/confirm", {
      method: "POST",
      body: JSON.stringify({ code, new_password }),
      requireAuth: false,
    }),

  /* ------------------------------ Users ------------------------------ */

  getUsers: (role?: string) => {
    const qs = role ? `?role=${role}` : "";
    return apiRequest(`/user${qs}`);
  },

  getUserById: (id: string) => apiRequest(`/user/${id}`),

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

  /* ------------------------------ Other ------------------------------ */

  // SUSPENDED: Organization and User Registration APIs
  // These endpoints are temporarily disabled per requirements
  // Uncomment when ready to re-enable

  /* ------------------------------ Organizations ------------------------------ */

getOrganizations: (params?: { page?: number; per_page?: number }) => {
  const qs = new URLSearchParams();

  if (params?.page) qs.append("page", String(params.page));
  if (params?.per_page) qs.append("per_page", String(params.per_page));

  const query = qs.toString() ? `?${qs.toString()}` : "";

  return apiRequest<{
    status: boolean;
    message: string;
    total: number;
    page: number;
    per_page: number;
    pages: number;
    items: {
      id: number;
      name: string;
      type: "shipper" | "transporter" | "backoffice";
      email: string | null;
      phone: string | null;
      created_at: string;
      updated_at: string;
      deleted: boolean;
    }[];
  }>(`/organization/${query}`);
},


  getTrucks: () => apiRequest("/truck"),
};

export default api;

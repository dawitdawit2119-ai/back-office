import i18n from "@/lib/i18n";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown,
    public fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends RequestInit {
  requireAuth?: boolean;
}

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
      "Accept-Language": i18n.language || "en",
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

/**
 * Performs an authenticated fetch; on success returns the Response (body not consumed).
 * On error, consumes body for ApiError message when JSON.
 */
async function fetchWithAuth(
  endpoint: string,
  options: RequestOptions = {},
  isRetry = false,
): Promise<Response> {
  if (!API_BASE_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is not defined. Please set it in .env.local",
    );
  }

  const { requireAuth = true, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    "Accept-Language": i18n.language || "en",
    ...(fetchOptions.headers as Record<string, string>),
  };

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
    console.log(`🚀 [API] ${fetchOptions.method || "GET"} ${endpoint}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
    credentials: "include",
  });

  if (response.status === 401 && requireAuth && !isRetry) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return fetchWithAuth(endpoint, options, true);
    }
    await logout();
    throw new ApiError(401, "Session expired");
  }

  if (!response.ok) {
    const contentType = response.headers.get("content-type");
    const isJson = contentType?.includes("application/json");
    const body = isJson ? await response.json() : null;

    let message: string = "Request failed";
    if (body && typeof body === "object") {
      if (Array.isArray((body as { detail?: unknown }).detail)) {
        message = (
          body as { detail: { loc?: string[]; msg?: string }[] }
        ).detail
          .map((e) => `${e.loc?.[e.loc.length - 1]}: ${e.msg}`)
          .join(", ");
      } else {
        const detail = (body as { detail?: unknown }).detail;
        const msg = (body as { message?: string }).message;
        if (typeof detail === "string") message = detail;
        else if (typeof msg === "string") message = msg;
      }
    }

    if (process.env.NODE_ENV === "development") {
      console.warn("[API Error Response]", {
        status: response.status,
        url: endpoint,
        body,
      });
    }

    throw new ApiError(response.status, message, body ?? undefined);
  }

  return response;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await fetchWithAuth(endpoint, options);

  if (response.status === 204) {
    return null as T;
  }

  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");
  const body = isJson ? await response.json() : null;

  return body as T;
}

/**
 * Same auth/refresh/error handling as apiRequest, but returns the raw Response
 * so callers can read CSV, blobs, or binary bodies.
 */
export async function apiRequestResponse(
  endpoint: string,
  options: RequestOptions = {},
): Promise<Response> {
  return fetchWithAuth(endpoint, options);
}

export type OrganizationType = "shipper" | "transporter" | "backoffice";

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

export const api = {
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

  logout: () => apiRequest("/auth/logout", { method: "POST" }),

  requestPasswordReset: (email: string) =>
    apiRequest("/auth/password-reset/request", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  confirmPasswordReset: (code: string, new_password: string) =>
    apiRequest("/auth/password-reset/confirm", {
      method: "POST",
      body: JSON.stringify({ code, new_password }),
    }),

  me: () => apiRequest<{ user_id: string; role: string }>("/auth/me"),

  getUsers: (role?: string) =>
    apiRequest(`/user/${role ? `?role=${role}` : ""}`),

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

  uploadOrganizationDocument: (formData: FormData) =>
    apiRequest("/organization/documents", {
      method: "POST",
      body: formData,
    }),

  listOrganizationDocuments: () =>
    apiRequest<Record<string, unknown>[]>("/organization/documents/list"),

  deleteOrganizationDocument: (documentId: number) =>
    apiRequest(`/organization/documents/${documentId}/delete`, {
      method: "DELETE",
    }),

  // CS Document Management - list all documents with filters
  getOrganizationDocumentsAll: (
    organizationId: number | null,
    params?: {
      document_type?: string;
      status?: string;
      entity_type?: string;
      page?: number;
      per_page?: number;
    },
  ) => {
    const qs = new URLSearchParams();
    if (organizationId != null)
      qs.append("organization_id", String(organizationId));
    if (params?.document_type) qs.append("document_type", params.document_type);
    if (params?.status) qs.append("status", params.status);
    if (params?.entity_type) qs.append("entity_type", params.entity_type);
    if (params?.page) qs.append("page", String(params.page));
    if (params?.per_page) qs.append("per_page", String(params.per_page));

    return apiRequest<OrganizationDocumentsAllApiResponse>(
      `/organization/documents/all${qs.toString() ? `?${qs}` : ""}`,
    );
  },

  getOrganizationDocumentPreview: (documentId: number) =>
    apiRequest<OrganizationDocument>(
      `/organization/documents/single/${documentId}`,
    ),

  updateOrganizationDocumentStatus: (
    documentId: number,
    data: {
      status: "approved" | "pending" | "in_active";
      rejection_reason?: string;
    },
  ) =>
    apiRequest(`/organization/documents/single/${documentId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

export type OrganizationDocument = {
  id: number;
  document_type: string;
  file_path?: string;
  truck_id: number | null;
  driver_id: number | null;
  presigned_url?: string | null;
  created_at?: string;
  updated_at?: string;
  status?: string;
  rejection_reason?: string | null;
};

export type OrganizationDocumentsAllApiResponse = {
  status?: boolean;
  message?: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: OrganizationDocument[];
};

export default api;

/**
 * API Service Utilities
 * Handles all backend communication with FastAPI
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface RequestOptions extends RequestInit {
  requireAuth?: boolean;
}

class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Generic API request handler
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { requireAuth = true, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };

  // Add auth token if required
  if (requireAuth) {
    const token = localStorage.getItem("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers,
    });

    // Handle non-JSON responses
    const contentType = response.headers.get("content-type");
    const isJson = contentType?.includes("application/json");

    if (!response.ok) {
      const errorMessage = isJson
        ? (await response.json()).detail || response.statusText
        : response.statusText;
      throw new ApiError(response.status, response.statusText, errorMessage);
    }

    return isJson ? await response.json() : ({} as T);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new Error(
      `Network error: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * API Methods
 */
export const api = {
  // Auth
  login: (email: string, password: string) =>
    apiRequest<{ user: Record<string, unknown>; token: string }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
        requireAuth: false,
      }
    ),

  logout: () =>
    apiRequest("/auth/logout", {
      method: "POST",
    }),

  // Orders
  getOrders: (filters?: Record<string, string | number | boolean>) => {
    const queryString = filters
      ? "?" + new URLSearchParams(filters as Record<string, string>).toString()
      : "";
    return apiRequest<unknown[]>(`/orders${queryString}`);
  },

  getOrderById: (id: string) => apiRequest<unknown>(`/orders/${id}`),

  // Transporters
  getTransporters: () => apiRequest<unknown[]>("/transporters"),

  getTransporterById: (id: string) =>
    apiRequest<unknown>(`/transporters/${id}`),

  // Users
  getUsers: (role?: string) => {
    const queryString = role ? `?role=${role}` : "";
    return apiRequest<unknown[]>(`/users${queryString}`);
  },

  getUserById: (id: string) => apiRequest<unknown>(`/users/${id}`),

  createUser: (userData: Record<string, unknown>) =>
    apiRequest("/users", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  updateUser: (id: string, userData: Record<string, unknown>) =>
    apiRequest(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(userData),
    }),

  // Prices
  getPrices: () => apiRequest<unknown[]>("/prices"),

  updatePrice: (id: string, priceData: Record<string, unknown>) =>
    apiRequest(`/prices/${id}`, {
      method: "PATCH",
      body: JSON.stringify(priceData),
    }),

  // Assignments
  assignOrder: (orderId: string, assignmentData: Record<string, unknown>) =>
    apiRequest(`/orders/${orderId}/assign`, {
      method: "POST",
      body: JSON.stringify(assignmentData),
    }),

  // GPS Tracking
  getGpsData: (orderId: string) =>
    apiRequest<unknown>(`/tracking/orders/${orderId}`),

  // System Configuration (Admin)
  getConfigs: () => apiRequest<unknown>("/system/configs"),

  updateConfig: (key: string, value: unknown) =>
    apiRequest("/system/configs", {
      method: "PATCH",
      body: JSON.stringify({ key, value }),
    }),

  // Analytics
  getAnalytics: (period?: string) => {
    const queryString = period ? `?period=${period}` : "";
    return apiRequest<unknown>(`/analytics${queryString}`);
  },
};

export { ApiError };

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
    apiRequest<{ user: any; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      requireAuth: false,
    }),

  logout: () =>
    apiRequest("/auth/logout", {
      method: "POST",
    }),

  // Orders
  getOrders: (filters?: Record<string, any>) => {
    const queryString = filters
      ? "?" + new URLSearchParams(filters).toString()
      : "";
    return apiRequest<any[]>(`/orders${queryString}`);
  },

  getOrderById: (id: string) => apiRequest<any>(`/orders/${id}`),

  // Transporters
  getTransporters: () => apiRequest<any[]>("/transporters"),

  getTransporterById: (id: string) => apiRequest<any>(`/transporters/${id}`),

  // Users
  getUsers: (role?: string) => {
    const queryString = role ? `?role=${role}` : "";
    return apiRequest<any[]>(`/users${queryString}`);
  },

  getUserById: (id: string) => apiRequest<any>(`/users/${id}`),

  createUser: (userData: any) =>
    apiRequest("/users", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  updateUser: (id: string, userData: any) =>
    apiRequest(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(userData),
    }),

  // Prices
  getPrices: () => apiRequest<any[]>("/prices"),

  updatePrice: (id: string, priceData: any) =>
    apiRequest(`/prices/${id}`, {
      method: "PATCH",
      body: JSON.stringify(priceData),
    }),

  // Assignments
  assignOrder: (orderId: string, assignmentData: any) =>
    apiRequest(`/orders/${orderId}/assign`, {
      method: "POST",
      body: JSON.stringify(assignmentData),
    }),

  // GPS Tracking
  getGpsData: (orderId: string) =>
    apiRequest<any>(`/tracking/orders/${orderId}`),

  // System Configuration (Admin)
  getConfigs: () => apiRequest<any>("/system/configs"),

  updateConfig: (key: string, value: any) =>
    apiRequest("/system/configs", {
      method: "PATCH",
      body: JSON.stringify({ key, value }),
    }),

  // Analytics
  getAnalytics: (period?: string) => {
    const queryString = period ? `?period=${period}` : "";
    return apiRequest<any>(`/analytics${queryString}`);
  },
};

export { ApiError };

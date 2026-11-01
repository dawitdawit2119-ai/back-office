import i18n from "@/lib/i18n";

/* ------------------------------------------------------------------ config */

const rawApiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:8000"
    : "https://dxbwhjuvzlyvd.cloudfront.net/api/v1");

/** Backend base URL (includes the `/api/v1` prefix when configured that way). */
export const API_BASE_URL = rawApiBaseUrl.replace(/\/$/, "");

/* ------------------------------------------------------------------ errors */

/**
 * Error thrown for every non-2xx backend answer.
 *
 * Backend error shapes:
 *   FastAPI:              { "detail": "..." } | { "detail": [{ loc, msg }] }
 *   CustomHTTPException:  { "error": "...", "code": "...", "status_code": 400 }
 *   Validation (422):     { "error": "Validation failed", "code": "VALIDATION_ERROR", "fields": { field: msg } }
 *
 * The constructor keeps the historic positional signature `(status, message, data, fields)`.
 */
export class ApiError extends Error {
  /** Backend error code, e.g. INVALID_CREDENTIALS, CAPTCHA_EXPIRED. */
  code?: string;
  /** Seconds from a `Retry-After` header (429). */
  retryAfter?: number;

  constructor(
    public status: number,
    message: string,
    public data?: unknown,
    public fields?: Record<string, string>,
    extra: { code?: string; retryAfter?: number } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.code = extra.code ?? extractErrorCode(data);
    this.retryAfter = extra.retryAfter;
  }

  /** Alias of `data` (the parsed error body), matching the shipper app. */
  get body(): unknown {
    return this.data;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

export const NETWORK_ERROR_CODE = "NETWORK_ERROR";

export function extractErrorMessage(body: unknown): string | undefined {
  if (!body || typeof body !== "object") {
    return typeof body === "string" && body ? body : undefined;
  }
  const b = body as Record<string, unknown>;
  if (typeof b.error === "string" && b.error) {
    // A 422 carries a generic "Validation failed"; prefer the field messages.
    if (b.fields && typeof b.fields === "object") {
      const messages = Object.values(b.fields as Record<string, unknown>)
        .filter((v): v is string => typeof v === "string" && v.length > 0)
        .map((m) => m.replace(/^Value error,\s*/i, ""));
      if (messages.length > 0) return messages.join(". ");
    }
    return b.error;
  }
  if (typeof b.detail === "string") return b.detail;
  if (Array.isArray(b.detail) && b.detail.length > 0) {
    return (b.detail as { loc?: unknown[]; msg?: string }[])
      .map((e) => {
        const field = Array.isArray(e.loc) ? e.loc[e.loc.length - 1] : undefined;
        const msg = (e.msg ?? "").replace(/^Value error,\s*/i, "");
        return field !== undefined && field !== "body" ? `${String(field)}: ${msg}` : msg;
      })
      .join(", ");
  }
  if (b.detail && typeof b.detail === "object") {
    const d = b.detail as Record<string, unknown>;
    if (typeof d.message === "string") return d.message;
  }
  if (typeof b.message === "string") return b.message;
  return undefined;
}

export function extractErrorCode(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  if (typeof b.code === "string") return b.code;
  if (b.detail && typeof b.detail === "object" && !Array.isArray(b.detail)) {
    const code = (b.detail as Record<string, unknown>).code;
    if (typeof code === "string") return code;
  }
  return undefined;
}

function extractFields(body: unknown): Record<string, string> | undefined {
  if (!body || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  if (b.fields && typeof b.fields === "object") {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(b.fields as Record<string, unknown>)) {
      out[k] = String(v);
    }
    return out;
  }
  if (Array.isArray(b.detail)) {
    const out: Record<string, string> = {};
    for (const item of b.detail as { loc?: unknown[]; msg?: string }[]) {
      const field = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : undefined;
      if (field !== undefined && item.msg) out[String(field)] = item.msg;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return undefined;
}

/** Seconds to wait, from a `Retry-After` header (delta-seconds or HTTP date). */
export function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.round(seconds));
  const date = Date.parse(value);
  if (!Number.isNaN(date)) return Math.max(0, Math.round((date - Date.now()) / 1000));
  return undefined;
}

/** Build an ApiError from a failed Response (reads a clone of the body). */
export async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  if (process.env.NODE_ENV === "development") {
    console.warn("[API Error Response]", { status: response.status, url: response.url, body });
  }
  return new ApiError(
    response.status,
    extractErrorMessage(body) || response.statusText || "Request failed",
    body ?? undefined,
    extractFields(body),
    {
      code: extractErrorCode(body),
      retryAfter: parseRetryAfter(response.headers.get("Retry-After")),
    },
  );
}

/** Wait in whole minutes from a 429 ApiError (rounded up, at least 1). */
export function retryAfterMinutes(err: ApiError): number {
  return Math.max(1, Math.ceil((err.retryAfter ?? 60) / 60));
}

/* ---------------------------------------------------------- token storage */

const ACCESS_TOKEN_KEY = "access_token"; // sessionStorage
const REFRESH_TOKEN_KEY = "refresh_token"; // localStorage
const USER_CACHE_KEY = "wetruck_user"; // legacy, localStorage

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

/** Store tokens from a login / refresh / password-change response. */
export function storeAuthTokens(data: {
  access_token?: string | null;
  refresh_token?: string | null;
}): void {
  if (typeof window === "undefined") return;
  try {
    if (data.access_token) sessionStorage.setItem(ACCESS_TOKEN_KEY, data.access_token);
    // Refresh tokens rotate on every use: always keep the newest one.
    if (data.refresh_token) localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token);
  } catch {
    // storage unavailable (private mode): the refresh cookie still works
  }
}

export function clearAuthTokens(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_CACHE_KEY);
  } catch {
    // ignore
  }
}

/* ---------------------------------------------------- session / events */

export const AUTH_EVENTS = {
  /** Refresh failed: tokens were cleared. AuthProvider resets its state. */
  sessionExpired: "wetruck:session-expired",
} as const;

/** Pages that must work without a session (no redirect to /sign-in from there). */
export const PUBLIC_AUTH_PATHS = ["/sign-in", "/forgot-password", "/reset-password", "/privacy-policy"];

export function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

type Navigate = (path: string) => void;
let navigateHandler: Navigate | null = null;

/** AuthProvider registers router.replace here so redirects stay client-side. */
export function setAuthNavigationHandler(handler: Navigate | null): void {
  navigateHandler = handler;
}

function endSession(): void {
  clearAuthTokens();
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_EVENTS.sessionExpired));
  if (!isPublicAuthPath(window.location.pathname)) {
    if (navigateHandler) navigateHandler("/sign-in");
    else window.location.href = "/sign-in";
  }
}

/* --------------------------------------------------------------- refresh */

let refreshPromise: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  // Read the token at call time: another tab may have rotated it while we waited.
  const stored = getRefreshToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": i18n.language || "en",
  };
  const init: RequestInit = { method: "POST", credentials: "include", headers };
  if (stored) {
    // The backend reads the refresh token from the JSON body (or the refresh cookie) and
    // ignores an Authorization header. Sent in the body, the rotated token comes back.
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify({ refresh_token: stored });
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, init);
    if (!response.ok) return false;
    const data = (await response.json().catch(() => null)) as {
      access_token?: string;
      refresh_token?: string;
    } | null;
    if (!data?.access_token) return false;
    storeAuthTokens(data);
    return true;
  } catch {
    return false;
  }
}

type LockManagerLike = {
  request: <T>(name: string, cb: () => Promise<T>) => Promise<T>;
};

function getLockManager(): LockManagerLike | null {
  if (typeof navigator === "undefined") return null;
  const locks = (navigator as Navigator & { locks?: LockManagerLike }).locks;
  return locks && typeof locks.request === "function" ? locks : null;
}

/**
 * Refresh the access token. Concurrent callers share one in-flight request (and, where the
 * Web Locks API exists, tabs refresh one after another), because refresh tokens rotate and
 * reusing an old one makes the backend revoke the whole session.
 */
export function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    const locks = getLockManager();
    const run = locks ? locks.request("wetruck-backoffice-refresh", doRefresh) : doRefresh();
    refreshPromise = run.finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/* -------------------------------------------------------------- authFetch */

export type AuthFetchInit = RequestInit & {
  /** Don't refresh/retry on 401 and don't log out (login, refresh, public endpoints). */
  skipAuthRefresh?: boolean;
  /** Legacy: `requireAuth: false` = no Authorization header and no refresh. */
  requireAuth?: boolean;
};

const NO_REFRESH_ENDPOINTS = [
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
  "/auth/captcha",
  "/auth/verify-captcha",
  "/auth/password-reset/request",
  "/auth/password-reset/confirm",
];

function resolveUrl(input: string): string {
  if (/^https?:\/\//i.test(input)) return input;
  return `${API_BASE_URL}${input.startsWith("/") ? input : `/${input}`}`;
}

function buildHeaders(init: RequestInit, token: string | null): Headers {
  const headers = new Headers(init.headers);
  if (!headers.has("Accept-Language")) headers.set("Accept-Language", i18n.language || "en");
  if (typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

/**
 * fetch() for the backend API.
 *
 *   - `input`: an endpoint path ("/cs/onboarding") resolved against API_BASE_URL, or an absolute URL.
 *   - adds `Authorization: Bearer <access token>`, `Accept-Language`, `credentials: "include"`,
 *     and `Content-Type: application/json` when the body is a string (FormData untouched).
 *   - on 401: one shared refresh (refresh token in the JSON body), then retries the request
 *     once; if that still fails, clears the session and goes to /sign-in.
 *
 * Returns the raw Response (body unread). Network failures reject with
 * ApiError(status 0, code NETWORK_ERROR).
 */
export async function authFetch(input: string, init: AuthFetchInit = {}): Promise<Response> {
  const { skipAuthRefresh, requireAuth = true, ...requestInit } = init;
  const url = resolveUrl(input);
  const path = url.startsWith(API_BASE_URL) ? url.slice(API_BASE_URL.length).split("?")[0] : url;
  const canRefresh =
    requireAuth && !skipAuthRefresh && !NO_REFRESH_ENDPOINTS.some((p) => path.startsWith(p));

  const send = async (): Promise<{ response: Response; token: string | null }> => {
    const token = requireAuth ? getAccessToken() : null;
    try {
      const response = await fetch(url, {
        ...requestInit,
        headers: buildHeaders(requestInit, token),
        credentials: "include",
      });
      return { response, token };
    } catch (err) {
      if ((err as { name?: string } | null)?.name === "AbortError") throw err;
      throw new ApiError(0, i18n.t("auth.error_network"), undefined, undefined, {
        code: NETWORK_ERROR_CODE,
      });
    }
  };

  let { response, token: usedToken } = await send();

  if (response.status === 401 && canRefresh) {
    // Another request may already have refreshed while this one was in flight.
    const current = getAccessToken();
    const refreshed = (current !== null && current !== usedToken) || (await refreshAccessToken());
    if (refreshed) {
      ({ response, token: usedToken } = await send());
    }
    if (response.status === 401) endSession();
  }

  return response;
}

/**
 * JSON helper on top of authFetch: throws ApiError on non-2xx, returns `undefined`
 * for 204 / empty bodies.
 */
export async function apiFetchJson<T>(endpoint: string, init: AuthFetchInit = {}): Promise<T> {
  const response = await authFetch(endpoint, init);
  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

/* ------------------------------------------------- legacy helpers (kept) */

/** Legacy JSON helper used across modules. Returns `null` for 204/empty bodies. */
export async function apiRequest<T>(endpoint: string, options: AuthFetchInit = {}): Promise<T> {
  const data = await apiFetchJson<T>(endpoint, options);
  return (data === undefined ? null : data) as T;
}

/**
 * Same auth/refresh/error handling as apiRequest, but returns the raw Response
 * so callers can read CSV, blobs, or binary bodies. Throws ApiError on non-2xx.
 */
export async function apiRequestResponse(
  endpoint: string,
  options: AuthFetchInit = {},
): Promise<Response> {
  const response = await authFetch(endpoint, options);
  if (!response.ok) throw await toApiError(response);
  return response;
}

/** Filename from a Content-Disposition header, if any. */
export function filenameFromContentDisposition(value: string | null): string | null {
  if (!value) return null;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(value);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      return star[1];
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(value);
  return plain ? plain[1] : null;
}

/** GET an endpoint as a file and trigger a browser download. */
export async function downloadFile(endpoint: string, fallbackName: string): Promise<void> {
  const response = await apiRequestResponse(endpoint);
  const blob = await response.blob();
  const name =
    filenameFromContentDisposition(response.headers.get("Content-Disposition")) || fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------------------------------------- auth calls */

export type BackofficeLoginRole = "admin" | "cs";

export type LoginResult = {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
  role: string;
  organization_id?: number | null;
};

/** Revoke the session on the backend (`all` = every device) and clear local tokens. */
export async function logoutRequest(all = false): Promise<void> {
  const refreshToken = getRefreshToken();
  try {
    await authFetch(`/auth/logout${all ? "?all=true" : ""}`, {
      method: "POST",
      skipAuthRefresh: true,
      body: JSON.stringify(refreshToken ? { refresh_token: refreshToken } : {}),
    });
  } catch {
    // Clear local data even if the backend is unreachable.
  } finally {
    clearAuthTokens();
  }
}

/* ------------------------------------------------------------------ types */

export type OrganizationType = "shipper" | "transporter" | "backoffice" | "clearing_agent";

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

export type OrganizationDocument = {
  id: number;
  document_type: string;
  file_path?: string;
  truck_id: number | null;
  driver_id: number | null;
  organization_id?: number | null;
  presigned_url?: string | null;
  file_ext?: string | null;
  expired_at?: string | null;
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

/* --------------------------------------------------------------- api object */

export const api = {
  login: (
    email: string,
    password: string,
    role: BackofficeLoginRole,
    captchaId?: string,
    captchaSolution?: string,
  ) =>
    apiFetchJson<LoginResult>("/auth/login", {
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

  /** Logout this device; pass `true` to sign out of all devices. */
  logout: (all = false) => logoutRequest(all),

  requestPasswordReset: (email: string) =>
    apiRequest<{ message: string }>("/auth/password-reset/request", {
      method: "POST",
      requireAuth: false,
      body: JSON.stringify({ email }),
    }),

  /** The reset code is bound to the account, so the email is required. */
  confirmPasswordReset: (email: string, code: string, new_password: string) =>
    apiRequest<{ message: string }>("/auth/password-reset/confirm", {
      method: "POST",
      requireAuth: false,
      body: JSON.stringify({ email, code, new_password }),
    }),

  /** Change password (signed in). Returns fresh tokens; other sessions are revoked. */
  changePassword: async (current_password: string, new_password: string) => {
    const data = await apiFetchJson<LoginResult & { message?: string }>("/auth/password-reset", {
      method: "POST",
      body: JSON.stringify({ current_password, new_password }),
    });
    if (data) storeAuthTokens(data);
    return data;
  },

  me: () => apiRequest<Record<string, unknown>>("/auth/me"),

  getUsers: (role?: string) => apiRequest(`/user/${role ? `?role=${role}` : ""}`),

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
    return apiRequest<OrganizationListResponse>(`/organization/${qs.toString() ? `?${qs}` : ""}`);
  },

  getOrganizationById: (id: number) => apiRequest<Organization>(`/organization/${id}`),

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
    if (organizationId != null) qs.append("organization_id", String(organizationId));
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
    apiRequest<OrganizationDocument>(`/organization/documents/single/${documentId}`),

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

export default api;

"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  AUTH_EVENTS,
  ApiError,
  apiFetchJson,
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  logoutRequest,
  refreshAccessToken,
  setAuthNavigationHandler,
  storeAuthTokens,
  type LoginResult,
} from "@/lib/api";
import type { AdminAppRole } from "@/lib/zod";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  full_name: string;
  role: AdminAppRole;
  organization_id: number | null;
}

export interface LogoutOptions {
  /** Revoke every session of this user (?all=true). */
  allDevices?: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
    role: AdminAppRole,
    captchaId?: string,
    captchaSolution?: string,
  ) => Promise<void>;
  logout: (options?: LogoutOptions) => Promise<void>;
  /** Re-read /auth/me (e.g. after a profile change). */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Error code used when an account of another type signs in to the back office. */
export const ROLE_NOT_ALLOWED = "ROLE_NOT_ALLOWED";

type MeResponse = {
  id: number;
  username: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  user_type: string;
  organization_id?: number | null;
};

function isBackofficeRole(role: string): role is AdminAppRole {
  return role === "admin" || role === "cs";
}

/** Lenient mapping: /auth/me may return null full_name / updated_at. */
function toAuthUser(me: MeResponse): AuthUser | null {
  if (!me || typeof me.id !== "number" || !isBackofficeRole(me.user_type)) return null;
  const first = me.first_name ?? null;
  const last = me.last_name ?? null;
  return {
    id: me.id,
    username: me.username,
    email: me.email,
    first_name: first,
    last_name: last,
    full_name: me.full_name || [first, last].filter(Boolean).join(" ") || me.username,
    role: me.user_type,
    organization_id: me.organization_id ?? null,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Let the API layer redirect through the router when a session ends.
  useEffect(() => {
    setAuthNavigationHandler((path) => router.replace(path));
    return () => setAuthNavigationHandler(null);
  }, [router]);

  // Refresh failed somewhere in the app: forget the user.
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EVENTS.sessionExpired, onExpired);
    return () => window.removeEventListener(AUTH_EVENTS.sessionExpired, onExpired);
  }, []);

  const loadMe = useCallback(async (): Promise<AuthUser | null> => {
    const me = await apiFetchJson<MeResponse>("/auth/me");
    return toAuthUser(me);
  }, []);

  /* ---------------- BOOTSTRAP ---------------- */

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        if (!getAccessToken()) {
          // New tab: the access token lives in sessionStorage, the refresh token survives.
          if (!getRefreshToken()) return;
          const refreshed = await refreshAccessToken();
          if (!refreshed) {
            clearAuthTokens();
            return;
          }
        }
        // authFetch refreshes once on 401 and ends the session if that fails.
        const me = await loadMe();
        if (cancelled) return;
        if (me) {
          setUser(me);
        } else {
          clearAuthTokens();
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [loadMe]);

  /* ---------------- LOGIN ---------------- */

  /**
   * Throws ApiError on failure. Codes to handle in the UI:
   *   401 INVALID_CREDENTIALS, 400 CAPTCHA_INVALID | CAPTCHA_EXPIRED | CAPTCHA_INCORRECT,
   *   429 (err.retryAfter seconds), 403 ROLE_NOT_ALLOWED (non back-office account).
   * Captchas are single-use: always fetch a new one after a failure.
   */
  const login = async (
    email: string,
    password: string,
    role: AdminAppRole,
    captchaId?: string,
    captchaSolution?: string,
  ) => {
    const tokens = await apiFetchJson<LoginResult>("/auth/login", {
      method: "POST",
      requireAuth: false,
      body: JSON.stringify({
        email: email.trim(),
        password,
        role,
        captcha_id: captchaId,
        captcha_solution: captchaSolution,
      }),
    });

    storeAuthTokens(tokens);

    const me = await loadMe();
    if (!me) {
      await logoutRequest(false);
      throw new ApiError(
        403,
        "This account cannot use the back office.",
        undefined,
        undefined,
        { code: ROLE_NOT_ALLOWED },
      );
    }

    setUser(me);
    router.push(me.role === "admin" ? "/dashboard/admin" : "/dashboard/cs");
  };

  /* ---------------- LOGOUT ---------------- */

  const logout = async (options?: LogoutOptions) => {
    try {
      await logoutRequest(!!options?.allDevices);
    } finally {
      setUser(null);
      router.push("/sign-in");
    }
  };

  const refreshUser = useCallback(async () => {
    const me = await loadMe();
    if (me) setUser(me);
  }, [loadMe]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/* ---------------- HOOK ---------------- */

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

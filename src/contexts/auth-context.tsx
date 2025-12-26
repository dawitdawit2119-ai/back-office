"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import {
  LoginResponseSchema,
  RefreshTokenResponseSchema,
  MeSchema,
} from "@/lib/zod";
import api from "@/lib/api";
import type { AdminAppRole } from "@/lib/zod";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  full_name: string;
  role: AdminAppRole; // mapped from user_type
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, role: AdminAppRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL!;
if (!API_BASE) {
  throw new Error("NEXT_PUBLIC_API_BASE_URL is not defined");
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  /* ---------------- TOKEN HELPERS ---------------- */

  const getAccessToken = () => sessionStorage.getItem("access_token");
  const getRefreshToken = () => localStorage.getItem("refresh_token");

  const setAccessToken = (token: string) => {
    sessionStorage.setItem("access_token", token);
  };

  const clearSession = () => {
    sessionStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setUser(null);
  };

  /* ---------------- REFRESH TOKEN ---------------- */

  const refreshToken = useCallback(async (): Promise<boolean> => {
    const refresh = getRefreshToken();
    if (!refresh) return false;

    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });

      if (!res.ok) return false;

      const parsed = RefreshTokenResponseSchema.parse(await res.json());
      setAccessToken(parsed.access_token);
      return true;
    } catch {
      return false;
    }
  }, []);

  /* ---------------- BOOTSTRAP (/auth/me) ---------------- */

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const token = getAccessToken();
        if (!token) {
          setIsLoading(false);
          return;
        }

        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const parsed = MeSchema.parse(await res.json());

          if (!cancelled) {
            setUser({
              id: parsed.id,
              username: parsed.username,
              email: parsed.email,
              first_name: parsed.first_name,
              last_name: parsed.last_name,
              full_name: parsed.full_name,
              role: parsed.user_type,
            });
          }
          return;
        }

        // try refresh once
        const refreshed = await refreshToken();
        if (refreshed && !cancelled) {
          await bootstrap();
          return;
        }

        clearSession();
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [refreshToken]);

  /* ---------------- LOGIN ---------------- */

  const login = async (
    email: string,
    password: string,
    role: AdminAppRole
  ) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });

      if (!res.ok) {
        throw new Error("Invalid credentials");
      }

      const parsed = LoginResponseSchema.parse(await res.json());

      setAccessToken(parsed.access_token);
      localStorage.setItem("refresh_token", parsed.refresh_token);

      // 🔥 IMPORTANT: load real user data
      const meRes = await fetch(`${API_BASE}/auth/me`, {
        headers: {
          Authorization: `Bearer ${parsed.access_token}`,
        },
      });

      const me = MeSchema.parse(await meRes.json());

      setUser({
        id: me.id,
        username: me.username,
        email: me.email,
        first_name: me.first_name,
        last_name: me.last_name,
        full_name: me.full_name,
        role: me.user_type,
      });

      // Role-based redirect
      if (me.user_type === "admin") {
        router.push("/dashboard/admin");
      } else {
        router.push("/dashboard/cs");
      }
    } finally {
      setIsLoading(false);
    }
  };

  /* ---------------- LOGOUT ---------------- */

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    } finally {
      clearSession();
      router.push("/sign-in");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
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

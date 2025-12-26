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
import type { AdminAppRole } from "@/lib/zod";

interface AuthUser {
  id: number;
  role: AdminAppRole;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
    role: AdminAppRole
  ) => Promise<void>;
  logout: () => void;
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

  //Token helpers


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

  // Refresh token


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
              role: parsed.user_type,
            });
          }
          return;
        }

        // Try refresh once
        const refreshed = await refreshToken();
        if (refreshed && !cancelled) {
          bootstrap();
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

  // Login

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
  
      const userRole = parsed.role;
  
      setUser({
        id: -1,
        role: userRole,
      });
  
      // ✅ ROLE-BASED REDIRECT
      if (userRole === "admin") {
        router.push("/dashboard/admin");
      } else if (userRole === "cs") {
        router.push("/dashboard/cs");
      } else {
        router.push("/sign-in");
      }
    } finally {
      setIsLoading(false);
    }
  };
  


// logout
  const logout = () => {
    clearSession();
    router.push("/sign-in");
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
// hook
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

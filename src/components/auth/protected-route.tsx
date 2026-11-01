"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import type { AdminAppRole } from "@/lib/zod";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: readonly AdminAppRole[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace("/sign-in");
      return;
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace(user.role === "admin" ? "/dashboard/admin" : "/dashboard/cs");
    }
  }, [isLoading, isAuthenticated, user, allowedRoles, router]);

  if (isLoading || !user) return null;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}

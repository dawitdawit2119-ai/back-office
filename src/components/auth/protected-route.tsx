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
    console.log("ROLE DEBUG →", {
      userRole: user?.role,
      userRoleType: typeof user?.role,
      allowedRoles,
      match: allowedRoles?.includes(user?.role as string),
    });
    if (allowedRoles && !allowedRoles.includes(user.role as string)) {
      router.replace("/unauthorized");
    }
  }, [isLoading, isAuthenticated, user, allowedRoles, router]);

  if (isLoading || !user) return null;

  if (allowedRoles && !allowedRoles.includes(user.role as string)) {
    return null;
  }

  return <>{children}</>;
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import type { AdminAppRole } from "@/lib/zod";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: AdminAppRole[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If auth check finished and user is not logged in → go to sign-in
    if (!isLoading && !isAuthenticated) {
      router.push("/sign-in");
    }
  }, [isLoading, isAuthenticated, router]);

  // While checking auth → show nothing (or loader if you want)
  if (isLoading) {
    return null;
  }

  // Not authenticated → nothing (redirect already triggered)
  if (!isAuthenticated) {
    return null;
  }

  // Role not allowed → block access (can replace with 403 page later)
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return null;
  }

  // Authorized → render page
  return <>{children}</>;
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Only redirect if authenticated and not loading (initial load check)
    // Don't redirect during login attempts - let the sign-in view handle that
    if (isLoading || !isAuthenticated || !user) return;

    // Only redirect if we're on an auth page and user is authenticated
    if (isAuthenticated && user) {
      if (user.role === "admin") {
        router.push("/dashboard/admin");
      } else if (user.role === "cs") {
        router.push("/dashboard/cs");
      }
    }
  }, [isAuthenticated, isLoading, user, router]);

  // Don't hide the page during initial loading - show it
  // Only hide if user is already authenticated (will redirect)
  if (isAuthenticated && !isLoading) return null;

  return <>{children}</>;
}

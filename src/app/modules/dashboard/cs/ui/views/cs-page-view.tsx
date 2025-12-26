"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { MvpDashboard } from "@/components/mvpblocks";

export const CsPageView = () => {
  return (
    <ProtectedRoute allowedRoles={["cs"]}>
        <MvpDashboard />
    </ProtectedRoute>
  );
};

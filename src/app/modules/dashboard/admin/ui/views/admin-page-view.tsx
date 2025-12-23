"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { MvpDashboard } from "@/components/mvpblocks";

export const AdminDashboardView = () => {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
        <MvpDashboard />
    </ProtectedRoute>
  );
};

"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { DashboardOverview } from "@/app/modules/dashboard/ui/components/dashboard-overview";

export const AdminDashboardView = () => {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardOverview />
    </ProtectedRoute>
  );
};

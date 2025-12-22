"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  Package,
  Truck,
  Users,
  DollarSign,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { MvpDashboard } from "@/components/mvpblocks";

export const AdminDashboardView = () => {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
        <MvpDashboard />
    </ProtectedRoute>
  );
};

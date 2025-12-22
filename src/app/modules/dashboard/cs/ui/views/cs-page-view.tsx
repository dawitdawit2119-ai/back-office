"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  MapPin,
} from "lucide-react";
import { MvpDashboard } from "@/components/mvpblocks";

export const CsPageView = () => {
  return (
    <ProtectedRoute allowedRoles={["cs_team"]}>
        <MvpDashboard />
    </ProtectedRoute>
  );
};

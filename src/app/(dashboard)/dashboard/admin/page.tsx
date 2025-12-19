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

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <div className="p-6 space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground">
            System overview and management console
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Orders */}
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-brand-primary/10 flex items-center justify-center">
                <Package className="w-6 h-6 text-brand-primary" />
              </div>
              <span className="text-xs text-green-600 font-medium">
                +12.5%
              </span>
            </div>
            <h3 className="text-2xl font-bold text-card-foreground mb-1">
              1,234
            </h3>
            <p className="text-sm text-muted-foreground">Total Orders</p>
          </div>

          {/* Active Transporters */}
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-brand-secondary/10 flex items-center justify-center">
                <Truck className="w-6 h-6 text-brand-secondary" />
              </div>
              <span className="text-xs text-green-600 font-medium">+8.3%</span>
            </div>
            <h3 className="text-2xl font-bold text-card-foreground mb-1">
              156
            </h3>
            <p className="text-sm text-muted-foreground">Active Transporters</p>
          </div>

          {/* Total Users */}
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-brand-accent/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-brand-primary" />
              </div>
              <span className="text-xs text-green-600 font-medium">
                +15.2%
              </span>
            </div>
            <h3 className="text-2xl font-bold text-card-foreground mb-1">
              542
            </h3>
            <p className="text-sm text-muted-foreground">Total Users</p>
          </div>

          {/* Revenue */}
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-xs text-green-600 font-medium">
                +24.1%
              </span>
            </div>
            <h3 className="text-2xl font-bold text-card-foreground mb-1">
              2.4M ETB
            </h3>
            <p className="text-sm text-muted-foreground">Total Revenue</p>
          </div>
        </div>

        {/* Quick Actions and Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold text-card-foreground mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-primary" />
              Quick Actions
            </h2>
            <div className="space-y-3">
              <button className="w-full text-left px-4 py-3 rounded-lg border border-border hover:bg-brand-primary/5 hover:border-brand-primary transition-colors">
                <p className="font-medium text-foreground">Manage Users</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Add, edit, or deactivate system users
                </p>
              </button>
              <button className="w-full text-left px-4 py-3 rounded-lg border border-border hover:bg-brand-primary/5 hover:border-brand-primary transition-colors">
                <p className="font-medium text-foreground">
                  System Configuration
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Update system parameters and settings
                </p>
              </button>
              <button className="w-full text-left px-4 py-3 rounded-lg border border-border hover:bg-brand-primary/5 hover:border-brand-primary transition-colors">
                <p className="font-medium text-foreground">View Analytics</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Access detailed reports and insights
                </p>
              </button>
            </div>
          </div>

          {/* System Alerts */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold text-card-foreground mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
              System Alerts
            </h2>
            <div className="space-y-3">
              <div className="px-4 py-3 rounded-lg bg-yellow-50 border border-yellow-200">
                <p className="text-sm font-medium text-yellow-800">
                  3 Pending Transporter Approvals
                </p>
                <p className="text-xs text-yellow-600 mt-1">
                  Awaiting fleet verification
                </p>
              </div>
              <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200">
                <p className="text-sm font-medium text-red-800">
                  2 Unresolved Disputes
                </p>
                <p className="text-xs text-red-600 mt-1">
                  Require immediate attention
                </p>
              </div>
              <div className="px-4 py-3 rounded-lg bg-blue-50 border border-blue-200">
                <p className="text-sm font-medium text-blue-800">
                  System Backup Completed
                </p>
                <p className="text-xs text-blue-600 mt-1">Last backup: 2 hours ago</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-card-foreground mb-4">
            Recent Activity
          </h2>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center gap-4 pb-4 border-b border-border last:border-0 last:pb-0"
              >
                <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center flex-shrink-0">
                  <Package className="w-5 h-5 text-brand-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    New order created by Shipper #{100 + i}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {i} hour{i > 1 ? "s" : ""} ago
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}


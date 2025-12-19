"use client";

import { ProtectedRoute } from "@/components/auth/protected-route";
import {
  Package,
  Clock,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  MapPin,
} from "lucide-react";

export const CsPageView = () => {
  return (
    <ProtectedRoute allowedRoles={["cs_team"]}>
      <div className="p-6 space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            CS Team Dashboard
          </h1>
          <p className="text-muted-foreground">
            Order management and follow-up console
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Pending Orders */}
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-card-foreground mb-1">24</h3>
            <p className="text-sm text-muted-foreground">Pending Orders</p>
          </div>

          {/* In Transit */}
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-brand-primary/10 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-brand-primary" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-card-foreground mb-1">18</h3>
            <p className="text-sm text-muted-foreground">In Transit</p>
          </div>

          {/* Completed Today */}
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-card-foreground mb-1">12</h3>
            <p className="text-sm text-muted-foreground">Completed Today</p>
          </div>

          {/* Requires Attention */}
          <div className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-card-foreground mb-1">5</h3>
            <p className="text-sm text-muted-foreground">Requires Attention</p>
          </div>
        </div>

        {/* Today's Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Priority Tasks */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold text-card-foreground mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Priority Tasks
            </h2>
            <div className="space-y-3">
              <div className="px-4 py-3 rounded-lg border border-red-200 bg-red-50">
                <div className="flex items-start justify-between mb-2">
                  <p className="font-medium text-red-800 text-sm">
                    Commission Payment Overdue
                  </p>
                  <span className="text-xs text-red-600 bg-red-100 px-2 py-1 rounded">
                    Urgent
                  </span>
                </div>
                <p className="text-xs text-red-600">
                  Order #1234 - Transporter hasn't paid commission
                </p>
                <button className="mt-3 text-xs text-red-700 font-medium hover:underline">
                  Follow Up →
                </button>
              </div>

              <div className="px-4 py-3 rounded-lg border border-yellow-200 bg-yellow-50">
                <div className="flex items-start justify-between mb-2">
                  <p className="font-medium text-yellow-800 text-sm">
                    Transit Delay Alert
                  </p>
                  <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded">
                    High
                  </span>
                </div>
                <p className="text-xs text-yellow-600">
                  Order #1235 - Day 3, no GPS update
                </p>
                <button className="mt-3 text-xs text-yellow-700 font-medium hover:underline">
                  Check GPS →
                </button>
              </div>

              <div className="px-4 py-3 rounded-lg border border-orange-200 bg-orange-50">
                <div className="flex items-start justify-between mb-2">
                  <p className="font-medium text-orange-800 text-sm">
                    Price Confirmation Needed
                  </p>
                  <span className="text-xs text-orange-600 bg-orange-100 px-2 py-1 rounded">
                    Medium
                  </span>
                </div>
                <p className="text-xs text-orange-600">
                  3 orders awaiting manual price entry
                </p>
                <button className="mt-3 text-xs text-orange-700 font-medium hover:underline">
                  Review Prices →
                </button>
              </div>
            </div>
          </div>

          {/* Payment Follow-ups */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold text-card-foreground mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-brand-primary" />
              Payment Follow-ups
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-brand-primary/5 transition-colors">
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Order #1236
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Awaiting advance payment confirmation
                  </p>
                </div>
                <button className="text-xs text-brand-primary font-medium hover:underline">
                  Verify
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-brand-primary/5 transition-colors">
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Order #1237
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Final settlement due in 2 days
                  </p>
                </div>
                <button className="text-xs text-brand-primary font-medium hover:underline">
                  Remind
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-brand-primary/5 transition-colors">
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Order #1238
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Receipt uploaded, pending validation
                  </p>
                </div>
                <button className="text-xs text-brand-primary font-medium hover:underline">
                  Review
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-card-foreground">
              Recent Orders
            </h2>
            <button className="text-sm text-brand-primary font-medium hover:underline">
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr className="text-left">
                  <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase">
                    Order ID
                  </th>
                  <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase">
                    Shipper
                  </th>
                  <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase">
                    Route
                  </th>
                  <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase">
                    Status
                  </th>
                  <th className="pb-3 text-xs font-semibold text-muted-foreground uppercase">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[
                  {
                    id: "1234",
                    shipper: "ABC Corp",
                    route: "Route A",
                    status: "priced",
                  },
                  {
                    id: "1235",
                    shipper: "XYZ Ltd",
                    route: "Route B",
                    status: "in_transit",
                  },
                  {
                    id: "1236",
                    shipper: "DEF Inc",
                    route: "Route A",
                    status: "assigned",
                  },
                ].map((order) => (
                  <tr key={order.id} className="hover:bg-muted/50">
                    <td className="py-4 text-sm font-medium text-foreground">
                      #{order.id}
                    </td>
                    <td className="py-4 text-sm text-muted-foreground">
                      {order.shipper}
                    </td>
                    <td className="py-4 text-sm text-muted-foreground">
                      {order.route}
                    </td>
                    <td className="py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-brand-accent/30 text-brand-primary">
                        {order.status}
                      </span>
                    </td>
                    <td className="py-4">
                      <button className="text-sm text-brand-primary font-medium hover:underline">
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

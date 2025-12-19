"use client";

import {
  LayoutDashboard,
  Package,
  Truck,
  Users,
  DollarSign,
  MapPin,
  FileText,
  Settings,
  Bell,
  BarChart3,
  UserCog,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";

// Admin Menu Items
const adminMenuItems = [
  {
    title: "Dashboard",
    url: "/dashboard/admin",
    icon: LayoutDashboard,
  },
  {
    title: "User Management",
    url: "/dashboard/admin/users",
    icon: Users,
  },
  {
    title: "Orders Overview",
    url: "/dashboard/admin/orders",
    icon: Package,
  },
  {
    title: "Transporters",
    url: "/dashboard/admin/transporters",
    icon: Truck,
  },
  {
    title: "GPS Tracking",
    url: "/dashboard/admin/tracking",
    icon: MapPin,
  },
  {
    title: "Analytics & Reports",
    url: "/dashboard/admin/analytics",
    icon: BarChart3,
  },
  {
    title: "System Configuration",
    url: "/dashboard/admin/config",
    icon: Settings,
  },
  {
    title: "Audit Logs",
    url: "/dashboard/admin/audit",
    icon: FileText,
  },
  {
    title: "Disputes",
    url: "/dashboard/admin/disputes",
    icon: ShieldCheck,
  },
];

// CS Team Menu Items
const csMenuItems = [
  {
    title: "Dashboard",
    url: "/dashboard/cs",
    icon: LayoutDashboard,
  },
  {
    title: "Pending Orders",
    url: "/dashboard/cs/orders/pending",
    icon: Package,
  },
  {
    title: "Price Management",
    url: "/dashboard/cs/pricing",
    icon: DollarSign,
  },
  {
    title: "Transporter Assignment",
    url: "/dashboard/cs/assignments",
    icon: Truck,
  },
  {
    title: "Payment Follow-up",
    url: "/dashboard/cs/payments",
    icon: DollarSign,
  },
  {
    title: "GPS Monitoring",
    url: "/dashboard/cs/tracking",
    icon: MapPin,
  },
  {
    title: "Follow-up Tasks",
    url: "/dashboard/cs/followups",
    icon: Bell,
  },
  {
    title: "Order Status",
    url: "/dashboard/cs/orders/status",
    icon: FileText,
  },
];

export function DashboardSidebar() {
  const { user, logout } = useAuth();

  const menuItems = user?.role === "admin" ? adminMenuItems : csMenuItems;
  const roleLabel = user?.role === "admin" ? "Admin Portal" : "CS Team Portal";

  return (
    <Sidebar className="border-r border-sidebar-border">
      {/* Header */}
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-brand-primary">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-sidebar-foreground truncate">
              WeTruck
            </h2>
            <p className="text-xs text-sidebar-foreground/70 truncate">
              {roleLabel}
            </p>
          </div>
        </div>
      </SidebarHeader>

      <Separator className="bg-sidebar-border" />

      {/* Content */}
      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase text-sidebar-foreground/60 px-3 mb-2">
            Main Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <a
                      href={item.url}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="text-sm font-medium">{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {user?.role === "admin" && (
          <>
            <Separator className="my-4 bg-sidebar-border" />
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs uppercase text-sidebar-foreground/60 px-3 mb-2">
                Administration
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <a
                        href="/dashboard/admin/roles"
                        className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                      >
                        <UserCog className="w-5 h-5" />
                        <span className="text-sm font-medium">
                          Role Management
                        </span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="space-y-3">
          {/* User Info */}
          <div className="flex items-center gap-3 px-2">
            <div className="flex items-center justify-center w-9 h-9 rounded-full bg-brand-secondary text-white font-semibold text-sm">
              {user?.name
                ? user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2)
                : "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user?.name || "User"}
              </p>
              <p className="text-xs text-sidebar-foreground/60 truncate">
                {user?.email || ""}
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-sidebar-accent hover:bg-destructive/10 hover:text-destructive text-sidebar-accent-foreground transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

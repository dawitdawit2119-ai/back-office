"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  AlertTriangle,
  Lock,
  ChevronDown,
  ChevronUp,
  Building2,
} from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PasswordResetDialog } from "@/components/profile/password-reset-dialog";
import Image from "next/image";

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
    title: "User Management",
    url: "/dashboard/cs/users",
    icon: Users,
  },
  {
    title: "Organization Management",
    url: "/dashboard/cs/organizations",
    icon: Building2,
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
    url: "/dashboard/cs/assign-transporter",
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
  const pathname = usePathname();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [isProfileExpanded, setIsProfileExpanded] = useState(false);

  const menuItems = user?.role === "admin" ? adminMenuItems : csMenuItems;
  const roleLabel = user?.role === "admin" ? "Admin Portal" : "CS Team Portal";

  const handleLogout = () => {
    logout();
    setShowLogoutDialog(false);
  };

  return (
    <Sidebar className="border-r border-sidebar-border">
      {/* Header */}
      <SidebarHeader className="p-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-center">
            <Image
              src="/images/welogo.png"
              alt="WeTruck Logo"
              width={120}
              height={120}
              className="object-contain"
            />
          </div>
          <p className="text-xs text-sidebar-foreground/70 text-center truncate">
            {roleLabel}
          </p>
        </div>
      </SidebarHeader>

      <Separator className="bg-sidebar-border" />

      {/* Content */}
      <SidebarContent className="px-2 py-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1.5">
              {menuItems.map((item) => {
                const isActive = pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive}>
                      <Link
                        href={item.url}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                      >
                        <item.icon className="w-5 h-5" />
                        <span className="text-sm font-medium">{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {user?.role === "admin" && (
          <>
            <Separator className="my-3 bg-sidebar-border" />
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1.5">
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={pathname === "/dashboard/admin/roles"}>
                      <Link
                        href="/dashboard/admin/roles"
                        className="flex items-center gap-3 px-4 py-3 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                      >
                        <UserCog className="w-5 h-5" />
                        <span className="text-sm font-medium">
                          Role Management
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-4 border-t border-sidebar-border overflow-visible">
        <div className="space-y-3">
          {/* User Info / Profile Toggle */}
          <div
            onClick={() => setIsProfileExpanded(!isProfileExpanded)}
            className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-sidebar-accent cursor-pointer transition-colors group"
          >
            <div className="flex items-center justify-center w-9 h-9 rounded-full bg-white text-brand-primary font-bold text-sm shadow-sm">
              {user?.full_name
                ? user.full_name
                  .split(" ")
                  .map((n: string) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2)
                : "U"}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user?.full_name || "User"}
              </p>
              <p className="text-xs text-sidebar-foreground/60 truncate">
                {user?.email || ""}
              </p>
            </div>

            <div className="text-sidebar-foreground/40 group-hover:text-sidebar-foreground/70 transition-colors">
              {isProfileExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </div>
          </div>

          {/* Collapsible Actions */}
          {isProfileExpanded && (
            <div className="space-y-2 pt-1 animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Change Password Button */}
              <button
                onClick={() => setShowPasswordDialog(true)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-accent/50 hover:bg-brand-secondary/20 hover:text-brand-primary text-sidebar-accent-foreground transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span className="text-sm font-medium">Change Password</span>
              </button>

              {/* Logout Button */}
              <button
                onClick={() => setShowLogoutDialog(true)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-accent/50 hover:bg-destructive/10 hover:text-destructive text-sidebar-accent-foreground transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm font-medium">Logout</span>
              </button>
            </div>
          )}
        </div>
      </SidebarFooter>

      {/* Password Reset Dialog */}
      <PasswordResetDialog
        open={showPasswordDialog}
        onOpenChange={setShowPasswordDialog}
      />

      {/* Logout Confirmation Dialog */}
      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent className="sm:max-w-[380px] p-6">
          <DialogHeader className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-yellow-100">
                <AlertTriangle className="w-5 h-5 text-yellow-600" />
              </div>
              <DialogTitle className="text-lg">Confirm Logout</DialogTitle>
            </div>
            <DialogDescription className="text-sm">
              Are you sure you want to logout?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-3 sm:gap-3 mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowLogoutDialog(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleLogout}
              className="flex-1 bg-destructive hover:bg-destructive/90 text-white"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sidebar>
  );
}

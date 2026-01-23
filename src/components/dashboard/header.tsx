"use client";

import { Bell, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface DashboardHeaderProps {
  title?: string;
  showSearch?: boolean;
}

export function DashboardHeader({
  title = "Dashboard",
  showSearch = true,
}: DashboardHeaderProps) {
  return (
    <div className="border-b border-border bg-card/50 backdrop-blur-sm">
      <div className="flex items-center justify-between h-16 px-6">
        {/* Left side - Title */}
        <div>
          <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        </div>

        {/* Right side - Search and Notifications */}
        <div className="flex items-center gap-4">
          {showSearch && (
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search..."
                className="pl-9 w-64 h-9 bg-background focus-visible:ring-brand-primary"
              />
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="relative hover:bg-accent"
          >
            <Bell className="w-5 h-5 text-foreground" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
          </Button>
        </div>
      </div>
    </div>
  );
}


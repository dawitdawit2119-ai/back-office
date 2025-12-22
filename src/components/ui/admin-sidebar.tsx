'use client';

import { memo } from 'react';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  FileText,
  Activity,
  Database,
  Shield,
  Zap,
  Bell,
  Settings,
  Moon,
  Sun,
  User,
} from 'lucide-react';

const menuItems = [
  { title: 'Dashboard', icon: LayoutDashboard, href: '/dashboard/admin' },
  { title: 'Analytics', icon: BarChart3, href: '/dashboard/admin#analytics' },
  { title: 'Users', icon: Users, href: '/dashboard/admin#users' },
  { title: 'Content', icon: FileText, href: '/dashboard/admin#content' },
  { title: 'Activity', icon: Activity, href: '/dashboard/admin#activity' },
  { title: 'Security', icon: Shield, href: '/dashboard/admin#security' },
  { title: 'Settings', icon: Settings, href: '/dashboard/admin#settings' },
];

export const AdminSidebar = memo(() => {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" className="border-r border-white/10">
      <SidebarHeader className="bg-black">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="hover:bg-white/5 active:bg-white/10">
              <Link prefetch={false} href="/dashboard/admin">
                <div className="bg-white text-black flex aspect-square size-8 items-center justify-center rounded-lg">
                  <LayoutDashboard className="h-5 w-5" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-bold text-white uppercase tracking-wider">WeTruck</span>
                  <span className="truncate text-[10px] text-white/50 uppercase font-medium">Internal Console</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="bg-black">
        <SidebarGroup>
          <SidebarGroupLabel className="text-white/30 text-[10px] uppercase font-bold tracking-widest px-4 mb-2">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      className={`
                        transition-all duration-200
                        ${isActive 
                          ? 'bg-white text-black font-bold hover:bg-white hover:text-black' 
                          : 'text-white/70 hover:bg-white/10 hover:text-white'
                        }
                      `}
                    >
                      <Link prefetch={false} href={item.href}>
                        <Icon className={isActive ? 'text-black' : 'text-white/70'} />
                        <span className="uppercase text-[11px] tracking-wide">{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="bg-black border-t border-white/10 p-4">
        <SidebarMenu className="gap-2">
          <SidebarMenuItem>
            <SidebarMenuButton
              className="text-white/70 hover:bg-white/10 hover:text-white transition-colors"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
              <span className="uppercase text-[11px] tracking-wide">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="text-white/70 hover:bg-white/10 hover:text-white transition-colors">
              <Link prefetch={false} href="/profile">
                <User className="size-4" />
                <span className="uppercase text-[11px] tracking-wide">Admin Profile</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail className="hover:after:bg-white/20" />
    </Sidebar>
  );
});

AdminSidebar.displayName = 'AdminSidebar';

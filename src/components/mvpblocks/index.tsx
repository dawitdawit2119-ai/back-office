'use client';

import { useState } from 'react';
import { Users, Activity, DollarSign, Eye } from 'lucide-react';
import { DashboardCard } from '@/components/ui/dashboard-card';
import { RevenueChart } from '@/components/ui/revenue-chart';
import { UsersTable } from '@/components/ui/users-table';
import { QuickActions } from '@/components/ui/quick-actions';
import { SystemStatus } from '@/components/ui/system-status';
import { RecentActivity } from '@/components/ui/recent-activity';
import { DashboardHeader } from '@/components/ui/dashboard-header';

// Dashboard stats data
const stats = [
  {
    title: 'Total Users',
    value: '12,345',
    change: '+12%',
    changeType: 'positive' as const,
    icon: Users,
    color: 'text-brand-primary dark:text-brand-accent',
    bgColor: 'bg-brand-primary/10 dark:bg-brand-primary/20',
  },
  {
    title: 'Revenue',
    value: '$45,678',
    change: '+8.2%',
    changeType: 'positive' as const,
    icon: DollarSign,
    color: 'text-zinc-900 dark:text-zinc-100',
    bgColor: 'bg-zinc-100 dark:bg-zinc-800',
  },
  {
    title: 'Active Sessions',
    value: '2,456',
    change: '+15%',
    changeType: 'positive' as const,
    icon: Activity,
    color: 'text-zinc-900 dark:text-zinc-100',
    bgColor: 'bg-zinc-100 dark:bg-zinc-800',
  },
  {
    title: 'Page Views',
    value: '34,567',
    change: '-2.4%',
    changeType: 'negative' as const,
    icon: Eye,
    color: 'text-zinc-900 dark:text-zinc-100',
    bgColor: 'bg-zinc-100 dark:bg-zinc-800',
  },
];

export function MvpDashboard() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsRefreshing(false);
  };

  const handleExport = () => {
    console.log('Exporting data...');
  };

  const handleAddUser = () => {
    console.log('Adding new user...');
  };

  return (
    <>
      <DashboardHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRefresh={handleRefresh}
        onExport={handleExport}
        isRefreshing={isRefreshing}
      />

      <div className="flex flex-1 flex-col gap-2 p-2 pt-0 sm:gap-4 sm:p-4">
        <div className="min-h-[calc(100vh-4rem)] flex-1 rounded-lg p-3 sm:rounded-xl sm:p-4 md:p-6 bg-zinc-50 dark:bg-zinc-950/50">
          <div className="mx-auto max-w-6xl space-y-4 sm:space-y-6">
            <div className="px-2 sm:px-0">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-zinc-900 dark:text-zinc-50">
                Dashboard Overview
              </h1>
              <p className="text-zinc-500 text-sm sm:text-base">
                Internal platform metrics for WeTruck.
              </p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
              {stats.map((stat) => (
                <DashboardCard key={stat.title} stat={stat} />
              ))}
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-3">
              {/* Charts Section */}
              <div className="space-y-4 sm:space-y-6 xl:col-span-2">
                <RevenueChart />
                <UsersTable onAddUser={handleAddUser} />
              </div>

              {/* Sidebar Section */}
              <div className="space-y-4 sm:space-y-6">
                <QuickActions
                  onAddUser={handleAddUser}
                  onExport={handleExport}
                />
                <SystemStatus />
                <RecentActivity />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

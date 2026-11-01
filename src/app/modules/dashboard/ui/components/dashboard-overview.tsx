"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  Truck,
  ChevronRight,
  Ship,
  Package,
  ArrowRight,
  MapPin,
  ClipboardCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth-context";
import { useUsers } from "@/app/modules/dashboard/cs/users/hooks/use-users";
import {
  useOrganizations,
  type Organization,
} from "@/app/modules/dashboard/cs/organization/hooks/use-organizations";
import { useShips } from "@/app/modules/dashboard/cs/assign-transporter/server/hooks/use-ships";
import type { Ship as ShipType } from "@/app/modules/dashboard/cs/assign-transporter/server/types";

/* -------------------------------------------------------------------------- */
/*  Stat Card                                                                  */
/* -------------------------------------------------------------------------- */

import { useTranslation } from "react-i18next";
import { CsMetricsDashboard } from "./cs-metrics-dashboard";

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  href,
  loading,
  color = "brand",
}: {
  title: string;
  value: number;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  loading?: boolean;
  color?: "brand" | "blue" | "emerald" | "amber" | "rose";
}) {
  const colorMap = {
    brand: "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary",
    blue: "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
    emerald:
      "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    amber:
      "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
    rose: "bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400",
  };

  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 transition-all hover:border-brand-primary/40 hover:shadow-md"
    >
      <div className="flex items-center justify-between mb-4">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg ${colorMap[color]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <ChevronRight className="h-4 w-4 text-zinc-300 dark:text-zinc-600 group-hover:text-brand-primary transition-colors" />
      </div>
      {loading ? (
        <>
          <Skeleton className="h-8 w-16 mb-1" />
          <Skeleton className="h-4 w-24" />
        </>
      ) : (
        <>
          <p className="text-3xl font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
            {value.toLocaleString()}
          </p>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            {title}
          </p>
          {subtitle && (
            <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
              {subtitle}
            </p>
          )}
        </>
      )}
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/*  Quick‑action link                                                          */
/* -------------------------------------------------------------------------- */

function QuickLink({
  title,
  description,
  icon: Icon,
  href,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 transition-all hover:border-brand-primary/40 hover:shadow-sm"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-brand-primary transition-colors">
          {title}
        </h3>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-1">
          {description}
        </p>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-zinc-300 group-hover:text-brand-primary transition-colors" />
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/*  Recent Ships table (CS only)                                               */
/* -------------------------------------------------------------------------- */

function statusBadge(status: string) {
  const s = status.toLowerCase().replace(/_/g, " ");
  const map: Record<string, string> = {
    "price requested":
      "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
    assigned:
      "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
    priced:
      "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
    completed:
      "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
  };
  return (
    <Badge
      variant="outline"
      className={`text-[11px] font-semibold capitalize ${map[s] ?? "bg-zinc-100 text-zinc-600 border-zinc-200"}`}
    >
      {s}
    </Badge>
  );
}

function RecentShips({
  ships,
  loading,
  isAdmin,
}: {
  ships: ShipType[];
  loading: boolean;
  isAdmin: boolean;
}) {
  const { t } = useTranslation();
  const baseUrl = "/dashboard/cs/assign-transporter";

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
      <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Ship className="h-4 w-4 text-zinc-500" />
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            {t('recent_ships')}
          </h3>
        </div>
        {!isAdmin && (
          <Link
            href="/dashboard/cs/assign-transporter"
            className="text-xs font-medium text-brand-primary hover:underline flex items-center gap-1"
          >
            {t('view_all')} <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-3.5">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          ))
        ) : ships.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-zinc-500">
            {t('no_ships_found')}
          </div>
        ) : (
          ships.map((ship) => (
            <Link
              key={ship.id}
              href={`${baseUrl}/${ship.id}`}
              className="flex items-center gap-4 px-5 py-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
                <Package className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {ship.ship_number}
                </p>
                <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {ship.origin?.replace(/_/g, " ") ?? "—"}
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-zinc-400" />
                  <span className="truncate">
                    {ship.destination?.replace(/_/g, " ") ?? "—"}
                  </span>
                </div>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-1">
                {statusBadge(ship.status)}
                {ship.total_containers != null && (
                  <span className="text-[10px] text-zinc-400 font-medium tabular-nums">
                    {t('assigned_count', { count: ship.assigned_containers ?? 0, total: ship.total_containers })}
                  </span>
                )}
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Org breakdown (CS only)                                                    */
/* -------------------------------------------------------------------------- */

function OrgBreakdown({
  organizations,
  loading,
}: {
  organizations: Organization[];
  loading: boolean;
}) {
  const { t } = useTranslation();
  const counts = useMemo(() => {
    const shippers = organizations.filter((o) => o.type === "shipper").length;
    const transporters = organizations.filter(
      (o) => o.type === "transporter",
    ).length;
    return { shippers, transporters };
  }, [organizations]);

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
      <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-zinc-500" />
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            {t('org_breakdown')}
          </h3>
        </div>
        <Link
          href="/dashboard/cs/organizations"
          className="text-xs font-medium text-brand-primary hover:underline flex items-center gap-1"
        >
          {t('manage')} <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="p-5 space-y-4">
        {loading ? (
          <>
            <Skeleton className="h-6 w-full rounded" />
            <Skeleton className="h-6 w-full rounded" />
          </>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-600 dark:text-zinc-400">
                  {t('shippers')}
                </span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {counts.shippers}
                </span>
              </div>
              <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-primary transition-all"
                  style={{
                    width: `${organizations.length > 0 ? (counts.shippers / organizations.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-600 dark:text-zinc-400">
                  {t('transporters')}
                </span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {counts.transporters}
                </span>
              </div>
              <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all"
                  style={{
                    width: `${organizations.length > 0 ? (counts.transporters / organizations.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main dashboard component                                                   */
/* -------------------------------------------------------------------------- */

export function DashboardOverview() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const isAdmin = user?.role === "admin";

  // Data fetching
  const { data: usersData, isLoading: isUsersLoading } = useUsers({
    page: 1,
    per_page: 1,
  });
  const {
    organizations,
    total: organizationsTotal,
    isLoading: isOrgsLoading,
  } = useOrganizations<Organization>();
  const { data: shipsData, isLoading: isShipsLoading } = useShips({
    page: 1,
    per_page: 5,
  });

  // Counts
  const usersCount = usersData?.total ?? 0;
  const shipsCount = shipsData?.total ?? 0;
  const ships = shipsData?.items ?? [];

  const description = isAdmin
    ? t('manage_users_settings')
    : t('manage_users_orgs_ships');

  const greetingKey = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "good_morning";
    if (hour < 17) return "good_afternoon";
    return "good_evening";
  }, []);

  const displayName =
    user?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "there";

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t(greetingKey)}, {displayName}
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          {description}
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
        <StatCard
          title={t('total_users')}
          value={usersCount}
          icon={Users}
          href={isAdmin ? "/dashboard/admin/users" : "/dashboard/cs/users"}
          loading={isUsersLoading}
          color="brand"
        />
        {!isAdmin && (
          <>
            <StatCard
              title={t('organizations')}
              value={organizationsTotal}
              icon={Building2}
              href="/dashboard/cs/organizations"
              loading={isOrgsLoading}
              color="blue"
            />
            <StatCard
              title={t('ships')}
              value={shipsCount}
              icon={Ship}
              href="/dashboard/cs/assign-transporter"
              loading={isShipsLoading}
              color="emerald"
            />
          </>
        )}
      </div>

      {/* CS operations dashboard (GET /dashboards/cs, CS only) */}
      {!isAdmin && user?.role === "cs" && <CsMetricsDashboard />}

      {/* Main grid */}
      {isAdmin ? (
        /* Admin: simple quick actions list */
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider px-1">
            {t('quick_actions')}
          </h3>
          <QuickLink
            title={t('user_management')}
            description={t('create_manage_users')}
            icon={Users}
            href="/dashboard/admin/users"
          />
        </div>
      ) : (
        /* CS: ships + org breakdown + quick actions */
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left: Recent ships (2 cols) */}
          <div className="lg:col-span-2">
            <RecentShips
              ships={ships}
              loading={isShipsLoading}
              isAdmin={false}
            />
          </div>

          {/* Right sidebar */}
          <div className="space-y-6">
            <OrgBreakdown
              organizations={organizations}
              loading={isOrgsLoading}
            />

            {/* Quick actions */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider px-1">
                {t('quick_actions')}
              </h3>
              <QuickLink
                title={t('manage_users')}
                description={t('create_manage_users')}
                icon={Users}
                href="/dashboard/cs/users"
              />
              <QuickLink
                title={t('manage_orgs')}
                description={t('shipper_transporter_orgs')}
                icon={Building2}
                href="/dashboard/cs/organizations"
              />
              <QuickLink
                title={t("kyc_review_queue")}
                description={t("kyc_review_queue_description")}
                icon={ClipboardCheck}
                href="/dashboard/cs/onboarding"
              />
              <QuickLink
                title={t('assign_transporters')}
                description={t('review_ships_assign')}
                icon={Truck}
                href="/dashboard/cs/assign-transporter"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

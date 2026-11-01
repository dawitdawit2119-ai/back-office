"use client";

import { AlertTriangle, Bot, Inbox, Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatDuration, formatPercent } from "../../lib/format";
import { useVerificationStats } from "../../lib/hooks";

function Stat({
  icon: Icon,
  label,
  value,
  tone,
  hint,
}: {
  icon: typeof Inbox;
  label: string;
  value: React.ReactNode;
  tone?: "danger";
  hint?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-white p-3 dark:bg-zinc-950",
        tone === "danger" ? "border-rose-200 dark:border-rose-900" : "border-zinc-200 dark:border-zinc-800",
      )}
      title={hint}
    >
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          tone === "danger" ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
        )}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold leading-tight">{value}</p>
      </div>
    </div>
  );
}

export function StatsHeader() {
  const { t } = useTranslation("verification");
  const { data, isLoading, isError } = useVerificationStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[62px] w-full rounded-xl" />
        ))}
      </div>
    );
  }
  if (isError || !data) {
    return <p className="text-xs text-muted-foreground">{t("stats_unavailable")}</p>;
  }

  const dash = "—";
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat icon={Inbox} label={t("stat_pending")} value={data.pending ?? dash} />
      <Stat
        icon={AlertTriangle}
        label={t("stat_overdue")}
        value={data.overdue ?? dash}
        tone={data.overdue ? "danger" : undefined}
      />
      <Stat
        icon={Timer}
        label={t("stat_avg_decision")}
        value={data.avg_decision_minutes !== null ? formatDuration(data.avg_decision_minutes, t) : dash}
        hint={t("stat_last_30_days")}
      />
      <Stat
        icon={Bot}
        label={t("stat_auto_approval_rate")}
        value={formatPercent(data.auto_approval_rate)}
        hint={t("stat_last_30_days")}
      />
    </div>
  );
}

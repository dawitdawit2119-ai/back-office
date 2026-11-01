"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Download,
  Loader2,
  RefreshCw,
  Truck,
  Wallet,
  Workflow,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetchJson, downloadFile } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useOnboardingQueue } from "@/app/modules/dashboard/cs/onboarding/hooks/use-onboarding";

/* ------------------------------------------------------------------ types */
/* Mirrors src/api/schemas/dashboards.py (CsDashboardResponse). Money is a  */
/* Decimal and may arrive as a string.                                      */

type Money = number | string;
type KeyCount = { key: string | null; count: number };

type CsDashboard = {
  period: { date_from: string; date_to: string; timezone: string; generated_at: string };
  pipeline: {
    ships_by_status: KeyCount[] | null;
    items_by_status: KeyCount[] | null;
    price_requests: {
      price_requested: number;
      stale: number;
      stale_after_hours: number;
      oldest_waiting_hours: number | null;
    } | null;
    documents_pending_review: { ship_documents: number; ships: number; kyc_documents: number } | null;
    manual_payments_pending: { count: number; amount: Money; oldest_waiting_hours: number | null } | null;
    offers_exhausted: { load_groups: number; ships: number; reached_max_rounds: number } | null;
  } | null;
  in_flight: {
    items: { awaiting_pickup: number; in_transit: number; ships_in_transit: number } | null;
    late: { open_items: number; past_delivery_date: number; past_delivery_date_ships: number } | null;
    eta_late: { items_with_eta: number; eta_after_delivery_date: number } | null;
    open_alerts: { total: number; by_type: (KeyCount & { trucks: number })[] } | null;
    gps_offline: { trucks_on_trip: number; offline: number; offline_after_minutes: number } | null;
  } | null;
  money: {
    gmv: { items: number; ships: number; gmv: Money; returning_fees: Money; currency: string } | null;
    commission: {
      billed_count: number;
      billed_amount: Money;
      billed_vat: Money;
      collected_count: number;
      collected_amount: Money;
      uncollected_amount: Money;
      collection_rate: number | null;
      outstanding_all_time: Money;
    } | null;
    payables: {
      pending_count: number;
      pending_amount: Money;
      due_count: number;
      due_amount: Money;
      overdue_count: number;
      overdue_amount: Money;
      paid_in_period_count: number;
      paid_in_period_amount: Money;
    } | null;
    payouts: {
      sent_count: number;
      sent_amount: Money;
      pending_count: number;
      pending_amount: Money;
      failed_in_period_count: number;
    } | null;
    payout_sla: {
      sla_hours: number;
      paid_count: number;
      sla_hit_rate: number | null;
      median_delivered_to_paid_hours: number | null;
      unpaid_past_sla_count: number;
    } | null;
    shipper_invoices: {
      outstanding_count: number;
      outstanding_amount: Money;
      overdue_count: number;
      overdue_amount: Money;
      due_next_7_days_count: number;
      due_next_7_days_amount: Money;
    } | null;
  } | null;
  operations: {
    on_time: {
      delivered_items: number;
      on_time_items: number;
      on_time_rate: number | null;
      avg_hours_late_when_late: number | null;
    } | null;
    transit_by_route: {
      route: string;
      delivered_items: number;
      measured_items: number;
      avg_transit_hours: number | null;
      median_transit_hours: number | null;
      on_time_rate: number | null;
    }[] | null;
    price_lead_time: { priced_ships: number; avg_hours: number | null; median_hours: number | null } | null;
    auto_offers: {
      offers: number;
      accepted: number;
      declined: number;
      expired: number;
      offer_acceptance_rate: number | null;
      load_acceptance_rate: number | null;
      median_minutes_to_accept: number | null;
    } | null;
    truck_utilisation: {
      total_trucks: number;
      trucks_on_trip: number;
      utilisation: number | null;
    } | null;
  } | null;
  time_series: {
    date: string;
    ships_created: number | null;
    items_delivered: number | null;
    gmv: Money | null;
    commission_billed: Money | null;
    commission_collected: Money | null;
  }[] | null;
  top: {
    shippers: { organization_id: number; name: string | null; ships: number; containers: number; gmv: Money }[] | null;
    transporters: {
      organization_id: number;
      name: string | null;
      delivered_items: number;
      on_time_rate: number | null;
      avg_rating: number | null;
      ratings: number;
    }[] | null;
  } | null;
  errors: string[];
};

/* ---------------------------------------------------------------- helpers */

function isoDay(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDay(d);
}

function num(v: Money | null | undefined): number {
  if (v === null || v === undefined) return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function useFormatters() {
  const { i18n } = useTranslation();
  const locale = i18n.language === "am" ? "am-ET" : "en-US";
  return useMemo(
    () => ({
      int: (v: number | null | undefined) => (v === null || v === undefined ? "—" : v.toLocaleString(locale)),
      money: (v: Money | null | undefined, currency = "ETB") =>
        v === null || v === undefined
          ? "—"
          : `${num(v).toLocaleString(locale, { maximumFractionDigits: 0 })} ${currency}`,
      pct: (v: number | null | undefined) =>
        v === null || v === undefined ? "—" : `${(v * 100).toFixed(1)}%`,
      hours: (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v.toFixed(1)} h`),
    }),
    [locale],
  );
}

/* ------------------------------------------------------------- primitives */

function Section({
  title,
  icon: Icon,
  unavailable,
  actions,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  unavailable?: boolean;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
          <Icon className="h-4 w-4" />
          {title}
        </h2>
        {actions}
      </div>
      {unavailable ? <Unavailable /> : children}
    </section>
  );
}

function Unavailable() {
  const { t } = useTranslation();
  return (
    <p className="rounded-md bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-500">
      {t("csd_unavailable")}
    </p>
  );
}

function Metric({
  label,
  value,
  hint,
  tone = "default",
  href,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "default" | "warn" | "bad" | "good";
  href?: string;
}) {
  const toneClass = {
    default: "text-zinc-900 dark:text-zinc-100",
    warn: "text-amber-600 dark:text-amber-400",
    bad: "text-rose-600 dark:text-rose-400",
    good: "text-emerald-600 dark:text-emerald-400",
  }[tone];
  const body = (
    <>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className={cn("text-xl font-bold tabular-nums", toneClass)}>{value}</p>
      {hint && <p className="text-[11px] text-zinc-400">{hint}</p>}
    </>
  );
  const cls =
    "rounded-lg border border-zinc-100 dark:border-zinc-800 p-3 space-y-0.5 transition-colors";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-brand-primary/40")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function MetricGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{children}</div>;
}

function Block({ show, children }: { show: boolean; children: React.ReactNode }) {
  return show ? <>{children}</> : <Unavailable />;
}

function StatusBars({ rows, label }: { rows: KeyCount[] | null | undefined; label: string }) {
  const { t } = useTranslation();
  if (!rows) return <Unavailable />;
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      {rows.length === 0 ? (
        <p className="text-xs text-zinc-400">{t("csd_no_data")}</p>
      ) : (
        rows.map((r) => (
          <div key={r.key ?? "none"} className="flex items-center gap-2 text-xs">
            <span className="w-36 shrink-0 truncate text-zinc-600 dark:text-zinc-300">
              {(r.key ?? "—").replace(/_/g, " ")}
            </span>
            <div className="h-2 flex-1 rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div
                className="h-2 rounded-full bg-brand-primary"
                style={{ width: `${Math.max(2, (r.count / max) * 100)}%` }}
              />
            </div>
            <span className="w-10 text-right tabular-nums font-medium">{r.count}</span>
          </div>
        ))
      )}
    </div>
  );
}

type SeriesKey = "ships_created" | "items_delivered" | "gmv" | "commission_billed" | "commission_collected";

function TimeSeriesChart({ points }: { points: NonNullable<CsDashboard["time_series"]> }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const [metric, setMetric] = useState<SeriesKey>("ships_created");
  const values = points.map((p) => (p[metric] === null ? null : num(p[metric])));
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  const isMoney = metric === "gmv" || metric.startsWith("commission");
  const options: SeriesKey[] = ["ships_created", "items_delivered", "gmv", "commission_billed", "commission_collected"];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => setMetric(o)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              metric === o
                ? "bg-brand-primary text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300",
            )}
          >
            {t(`csd_series_${o}`)}
          </button>
        ))}
      </div>
      {points.length === 0 ? (
        <p className="text-xs text-zinc-400">{t("csd_no_data")}</p>
      ) : (
        <div className="flex h-40 items-end gap-[2px]" role="img" aria-label={t(`csd_series_${metric}`)}>
          {points.map((p, i) => {
            const v = values[i];
            return (
              <div
                key={p.date}
                className="group relative flex h-full flex-1 flex-col justify-end"
                title={`${p.date}: ${v === null ? "—" : isMoney ? f.money(v) : f.int(v)}`}
              >
                <div
                  className={cn(
                    "w-full rounded-t-sm",
                    v === null ? "bg-zinc-200 dark:bg-zinc-800" : "bg-brand-primary/80 group-hover:bg-brand-primary",
                  )}
                  style={{ height: v === null ? "2px" : `${Math.max(1, (v / max) * 100)}%` }}
                />
              </div>
            );
          })}
        </div>
      )}
      {points.length > 0 && (
        <div className="flex justify-between text-[10px] text-zinc-400">
          <span>{points[0].date}</span>
          <span>
            {t("csd_max")}: {isMoney ? f.money(max) : f.int(max)}
          </span>
          <span>{points[points.length - 1].date}</span>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- component */

export function CsMetricsDashboard() {
  const { t } = useTranslation();
  const f = useFormatters();
  const [dateFrom, setDateFrom] = useState(() => daysAgo(29));
  const [dateTo, setDateTo] = useState(() => isoDay(new Date()));
  const [exporting, setExporting] = useState<"money" | "operations" | null>(null);

  const qs = `date_from=${dateFrom}&date_to=${dateTo}`;
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["dashboards-cs", dateFrom, dateTo],
    queryFn: () => apiFetchJson<CsDashboard>(`/dashboards/cs?${qs}`),
    enabled: !!dateFrom && !!dateTo && dateFrom <= dateTo,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  // Applications waiting for a KYC decision (the dashboard only counts KYC documents).
  const { data: kycQueue } = useOnboardingQueue({ status: "submitted", per_page: 1 });

  const setPreset = (days: number) => {
    setDateFrom(daysAgo(days - 1));
    setDateTo(isoDay(new Date()));
  };

  const exportCsv = async (section: "money" | "operations") => {
    setExporting(section);
    try {
      await downloadFile(
        `/dashboards/cs/export?section=${section}&${qs}`,
        `dashboard_${section}_${dateFrom}_${dateTo}.csv`,
      );
    } catch (err) {
      toast.error(err instanceof ApiError && err.message ? err.message : t("csd_export_failed"));
    } finally {
      setExporting(null);
    }
  };

  const ExportButton = ({ section }: { section: "money" | "operations" }) => (
    <Button variant="outline" size="sm" className="h-8" onClick={() => exportCsv(section)} disabled={!!exporting}>
      {exporting === section ? (
        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
      ) : (
        <Download className="mr-1.5 h-3.5 w-3.5" />
      )}
      {t("csd_export_csv")}
    </Button>
  );

  const p = data?.pipeline;
  const fl = data?.in_flight;
  const m = data?.money;
  const o = data?.operations;
  const currency = m?.gmv?.currency ?? "ETB";

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{t("csd_title")}</h2>
          <p className="text-xs text-zinc-500">
            {data?.period
              ? t("csd_period", { from: data.period.date_from, to: data.period.date_to, tz: data.period.timezone })
              : t("csd_description")}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          {[7, 30, 90].map((d) => (
            <Button key={d} variant="ghost" size="sm" className="h-9" onClick={() => setPreset(d)}>
              {t("csd_last_days", { count: d })}
            </Button>
          ))}
          <div className="space-y-1">
            <label className="text-[11px] text-zinc-500" htmlFor="csd-from">
              {t("csd_from")}
            </label>
            <Input id="csd-from" type="date" className="h-9 w-[150px]" value={dateFrom} max={dateTo} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-zinc-500" htmlFor="csd-to">
              {t("csd_to")}
            </label>
            <Input id="csd-to" type="date" className="h-9 w-[150px]" value={dateTo} min={dateFrom} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => refetch()} disabled={isFetching} aria-label={t("csd_refresh")}>
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : isError || !data ? (
        <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{t("csd_load_failed")}</p>
      ) : (
        <>
          {data.errors.length > 0 && (
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">{t("csd_partial_data")}</p>
                <p className="opacity-80">{data.errors.join(" · ")}</p>
              </div>
            </div>
          )}

          {/* Pipeline */}
          <Section title={t("csd_pipeline")} icon={Workflow} unavailable={!p}>
            <MetricGrid>
              <Block show={!!p?.price_requests}>
                <Metric
                  label={t("csd_price_requests")}
                  value={f.int(p?.price_requests?.price_requested)}
                  hint={t("csd_oldest_waiting", { hours: f.hours(p?.price_requests?.oldest_waiting_hours) })}
                  href="/dashboard/cs/assign-transporter"
                />
                <Metric
                  label={t("csd_stale_price_requests", { hours: p?.price_requests?.stale_after_hours ?? 0 })}
                  value={f.int(p?.price_requests?.stale)}
                  tone={(p?.price_requests?.stale ?? 0) > 0 ? "warn" : "default"}
                />
              </Block>
              <Block show={!!p?.documents_pending_review}>
                <Metric
                  label={t("csd_ship_docs_pending")}
                  value={f.int(p?.documents_pending_review?.ship_documents)}
                  hint={t("csd_on_ships", { count: p?.documents_pending_review?.ships ?? 0 })}
                  href="/dashboard/cs/assign-transporter"
                />
                <Metric
                  label={t("csd_kyc_docs_pending")}
                  value={f.int(p?.documents_pending_review?.kyc_documents)}
                  href="/dashboard/cs/documents"
                />
              </Block>
              <Metric
                label={t("csd_kyc_applications_pending")}
                value={kycQueue ? f.int(kycQueue.total) : "—"}
                tone={(kycQueue?.total ?? 0) > 0 ? "warn" : "default"}
                href="/dashboard/cs/onboarding"
              />
              <Block show={!!p?.manual_payments_pending}>
                <Metric
                  label={t("csd_manual_payments_pending")}
                  value={f.int(p?.manual_payments_pending?.count)}
                  hint={`${f.money(p?.manual_payments_pending?.amount, currency)} · ${t("csd_oldest_waiting", {
                    hours: f.hours(p?.manual_payments_pending?.oldest_waiting_hours),
                  })}`}
                  href="/dashboard/cs/proof-of-payment"
                />
              </Block>
              <Block show={!!p?.offers_exhausted}>
                <Metric
                  label={t("csd_offers_exhausted")}
                  value={f.int(p?.offers_exhausted?.ships)}
                  hint={t("csd_offers_exhausted_hint", {
                    groups: p?.offers_exhausted?.load_groups ?? 0,
                    max: p?.offers_exhausted?.reached_max_rounds ?? 0,
                  })}
                  tone={(p?.offers_exhausted?.ships ?? 0) > 0 ? "bad" : "default"}
                />
              </Block>
            </MetricGrid>
            <div className="grid gap-6 md:grid-cols-2">
              <StatusBars rows={p?.ships_by_status} label={t("csd_ships_by_status")} />
              <StatusBars rows={p?.items_by_status} label={t("csd_items_by_status")} />
            </div>
          </Section>

          {/* In flight */}
          <Section title={t("csd_in_flight")} icon={Truck} unavailable={!fl}>
            <MetricGrid>
              <Block show={!!fl?.items}>
                <Metric label={t("csd_in_transit")} value={f.int(fl?.items?.in_transit)} hint={t("csd_on_ships", { count: fl?.items?.ships_in_transit ?? 0 })} />
                <Metric label={t("csd_awaiting_pickup")} value={f.int(fl?.items?.awaiting_pickup)} />
              </Block>
              <Block show={!!fl?.late}>
                <Metric
                  label={t("csd_late_items")}
                  value={f.int(fl?.late?.past_delivery_date)}
                  hint={t("csd_of_open", { count: fl?.late?.open_items ?? 0 })}
                  tone={(fl?.late?.past_delivery_date ?? 0) > 0 ? "bad" : "default"}
                />
              </Block>
              <Block show={!!fl?.eta_late}>
                <Metric
                  label={t("csd_eta_late")}
                  value={f.int(fl?.eta_late?.eta_after_delivery_date)}
                  hint={t("csd_with_eta", { count: fl?.eta_late?.items_with_eta ?? 0 })}
                  tone={(fl?.eta_late?.eta_after_delivery_date ?? 0) > 0 ? "warn" : "default"}
                />
              </Block>
              <Block show={!!fl?.open_alerts}>
                <Metric
                  label={t("csd_open_alerts")}
                  value={f.int(fl?.open_alerts?.total)}
                  hint={(fl?.open_alerts?.by_type ?? [])
                    .slice(0, 3)
                    .map((a) => `${(a.key ?? "—").replace(/_/g, " ")}: ${a.count}`)
                    .join(" · ")}
                  tone={(fl?.open_alerts?.total ?? 0) > 0 ? "warn" : "default"}
                />
              </Block>
              <Block show={!!fl?.gps_offline}>
                <Metric
                  label={t("csd_gps_offline")}
                  value={f.int(fl?.gps_offline?.offline)}
                  hint={t("csd_gps_offline_hint", {
                    trucks: fl?.gps_offline?.trucks_on_trip ?? 0,
                    minutes: fl?.gps_offline?.offline_after_minutes ?? 0,
                  })}
                  tone={(fl?.gps_offline?.offline ?? 0) > 0 ? "bad" : "default"}
                />
              </Block>
            </MetricGrid>
          </Section>

          {/* Money */}
          <Section title={t("csd_money")} icon={Wallet} unavailable={!m} actions={<ExportButton section="money" />}>
            <MetricGrid>
              <Block show={!!m?.gmv}>
                <Metric label={t("csd_gmv")} value={f.money(m?.gmv?.gmv, currency)} hint={t("csd_gmv_hint", { items: m?.gmv?.items ?? 0, ships: m?.gmv?.ships ?? 0 })} />
              </Block>
              <Block show={!!m?.commission}>
                <Metric label={t("csd_commission_billed")} value={f.money(m?.commission?.billed_amount, currency)} hint={t("csd_count", { count: m?.commission?.billed_count ?? 0 })} />
                <Metric
                  label={t("csd_commission_collected")}
                  value={f.money(m?.commission?.collected_amount, currency)}
                  hint={t("csd_collection_rate", { rate: f.pct(m?.commission?.collection_rate) })}
                  tone="good"
                />
              </Block>
              <Block show={!!m?.payables}>
                <Metric label={t("csd_payables_due")} value={f.money(m?.payables?.due_amount, currency)} hint={t("csd_count", { count: m?.payables?.due_count ?? 0 })} tone="warn" />
                <Metric
                  label={t("csd_payables_overdue")}
                  value={f.money(m?.payables?.overdue_amount, currency)}
                  hint={t("csd_count", { count: m?.payables?.overdue_count ?? 0 })}
                  tone={(m?.payables?.overdue_count ?? 0) > 0 ? "bad" : "default"}
                />
              </Block>
              <Block show={!!m?.payouts}>
                <Metric
                  label={t("csd_payouts_sent")}
                  value={f.money(m?.payouts?.sent_amount, currency)}
                  hint={t("csd_payouts_hint", {
                    count: m?.payouts?.sent_count ?? 0,
                    pending: m?.payouts?.pending_count ?? 0,
                    failed: m?.payouts?.failed_in_period_count ?? 0,
                  })}
                />
              </Block>
              <Block show={!!m?.payout_sla}>
                <Metric
                  label={t("csd_sla_hit_rate", { hours: m?.payout_sla?.sla_hours ?? 48 })}
                  value={f.pct(m?.payout_sla?.sla_hit_rate)}
                  hint={t("csd_unpaid_past_sla", { count: m?.payout_sla?.unpaid_past_sla_count ?? 0 })}
                  tone={(m?.payout_sla?.unpaid_past_sla_count ?? 0) > 0 ? "warn" : "good"}
                />
              </Block>
              <Block show={!!m?.shipper_invoices}>
                <Metric
                  label={t("csd_invoices_outstanding")}
                  value={f.money(m?.shipper_invoices?.outstanding_amount, currency)}
                  hint={t("csd_count", { count: m?.shipper_invoices?.outstanding_count ?? 0 })}
                />
                <Metric
                  label={t("csd_invoices_overdue")}
                  value={f.money(m?.shipper_invoices?.overdue_amount, currency)}
                  hint={t("csd_count", { count: m?.shipper_invoices?.overdue_count ?? 0 })}
                  tone={(m?.shipper_invoices?.overdue_count ?? 0) > 0 ? "bad" : "default"}
                />
              </Block>
            </MetricGrid>
          </Section>

          {/* Operations */}
          <Section title={t("csd_operations")} icon={Activity} unavailable={!o} actions={<ExportButton section="operations" />}>
            <MetricGrid>
              <Block show={!!o?.on_time}>
                <Metric
                  label={t("csd_on_time")}
                  value={f.pct(o?.on_time?.on_time_rate)}
                  hint={t("csd_on_time_hint", { onTime: o?.on_time?.on_time_items ?? 0, delivered: o?.on_time?.delivered_items ?? 0 })}
                  tone="good"
                />
              </Block>
              <Block show={!!o?.auto_offers}>
                <Metric
                  label={t("csd_auto_offer_acceptance")}
                  value={f.pct(o?.auto_offers?.offer_acceptance_rate)}
                  hint={t("csd_auto_offer_hint", {
                    accepted: o?.auto_offers?.accepted ?? 0,
                    offers: o?.auto_offers?.offers ?? 0,
                    minutes: o?.auto_offers?.median_minutes_to_accept?.toFixed(0) ?? "—",
                  })}
                />
              </Block>
              <Block show={!!o?.price_lead_time}>
                <Metric label={t("csd_price_lead_time")} value={f.hours(o?.price_lead_time?.median_hours)} hint={t("csd_count", { count: o?.price_lead_time?.priced_ships ?? 0 })} />
              </Block>
              <Block show={!!o?.truck_utilisation}>
                <Metric
                  label={t("csd_truck_utilisation")}
                  value={f.pct(o?.truck_utilisation?.utilisation)}
                  hint={t("csd_trucks_on_trip", { onTrip: o?.truck_utilisation?.trucks_on_trip ?? 0, total: o?.truck_utilisation?.total_trucks ?? 0 })}
                />
              </Block>
            </MetricGrid>
            <div className="space-y-2">
              <p className="text-xs font-medium text-zinc-500">{t("csd_transit_by_route")}</p>
              {!o?.transit_by_route ? (
                <Unavailable />
              ) : o.transit_by_route.length === 0 ? (
                <p className="text-xs text-zinc-400">{t("csd_no_data")}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-zinc-500">
                      <tr className="border-b border-zinc-100 dark:border-zinc-800">
                        <th className="py-1.5 text-left font-medium">{t("csd_route")}</th>
                        <th className="py-1.5 text-right font-medium">{t("csd_delivered")}</th>
                        <th className="py-1.5 text-right font-medium">{t("csd_avg_transit")}</th>
                        <th className="py-1.5 text-right font-medium">{t("csd_median_transit")}</th>
                        <th className="py-1.5 text-right font-medium">{t("csd_on_time")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {o.transit_by_route.map((r) => (
                        <tr key={r.route} className="border-b border-zinc-50 dark:border-zinc-900">
                          <td className="py-1.5">{r.route}</td>
                          <td className="py-1.5 text-right tabular-nums">{r.delivered_items}</td>
                          <td className="py-1.5 text-right tabular-nums">{f.hours(r.avg_transit_hours)}</td>
                          <td className="py-1.5 text-right tabular-nums">{f.hours(r.median_transit_hours)}</td>
                          <td className="py-1.5 text-right tabular-nums">{f.pct(r.on_time_rate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Section>

          {/* Daily */}
          <Section title={t("csd_daily")} icon={BarChart3} unavailable={!data.time_series}>
            {data.time_series && <TimeSeriesChart points={data.time_series} />}
          </Section>

          {/* Top */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Section title={t("csd_top_shippers")} icon={BarChart3} unavailable={!data.top?.shippers}>
              <RankTable
                rows={(data.top?.shippers ?? []).map((s) => ({
                  id: s.organization_id,
                  name: s.name,
                  cells: [f.int(s.ships), f.int(s.containers), f.money(s.gmv, currency)],
                }))}
                headers={[t("csd_ships"), t("csd_containers"), t("csd_gmv")]}
              />
            </Section>
            <Section title={t("csd_top_transporters")} icon={Truck} unavailable={!data.top?.transporters}>
              <RankTable
                rows={(data.top?.transporters ?? []).map((tr) => ({
                  id: tr.organization_id,
                  name: tr.name,
                  cells: [
                    f.int(tr.delivered_items),
                    f.pct(tr.on_time_rate),
                    tr.avg_rating === null ? "—" : `${tr.avg_rating.toFixed(1)} (${tr.ratings})`,
                  ],
                }))}
                headers={[t("csd_delivered"), t("csd_on_time"), t("csd_rating")]}
              />
            </Section>
          </div>
        </>
      )}
    </div>
  );
}

function RankTable({
  rows,
  headers,
}: {
  rows: { id: number; name: string | null; cells: React.ReactNode[] }[];
  headers: string[];
}) {
  const { t } = useTranslation();
  if (rows.length === 0) return <p className="text-xs text-zinc-400">{t("csd_no_data")}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="text-zinc-500">
          <tr className="border-b border-zinc-100 dark:border-zinc-800">
            <th className="py-1.5 text-left font-medium">{t("csd_organization")}</th>
            {headers.map((h) => (
              <th key={h} className="py-1.5 text-right font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className="border-b border-zinc-50 dark:border-zinc-900">
              <td className="py-1.5">
                <span className="mr-2 text-zinc-400">{i + 1}.</span>
                <Link href={`/dashboard/cs/organizations/${r.id}`} className="hover:underline hover:text-brand-primary">
                  {r.name || `#${r.id}`}
                </Link>
              </td>
              {r.cells.map((c, j) => (
                <td key={j} className="py-1.5 text-right tabular-nums">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

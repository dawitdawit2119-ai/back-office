"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const ALL = "__all__";

/* ------------------------------------------------------------ formatting */

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatMoney(
  amount: string | number | null | undefined,
  currency?: string | null,
): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const n = typeof amount === "number" ? amount : Number(amount);
  if (Number.isNaN(n)) return String(amount);
  const s = n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency ? `${s} ${currency}` : s;
}

export function parseOptionalInt(v: string): number | undefined {
  const trimmed = v.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

/* ------------------------------------------------------------ layout */

export function PageHeader({
  title,
  description,
  onRefresh,
  refreshing,
  actions,
}: {
  title: string;
  description?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  actions?: React.ReactNode;
}) {
  const { t } = useTranslation("operations");
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && (
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            {t("refresh")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function InfoNote({
  children,
  tone = "info",
  className,
}: {
  children: React.ReactNode;
  tone?: "info" | "warning";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex gap-2 rounded-lg border px-3 py-2 text-sm",
        tone === "warning"
          ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
          : "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200",
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function FilterBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-muted/30 p-3">
      {children}
    </div>
  );
}

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-1 text-xs font-medium", className)}>
      <span className="text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

/** Select with an "All" option; value undefined means no filter. */
export function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  renderLabel,
  allLabel,
  className,
}: {
  label: string;
  value: T | undefined;
  options: readonly T[];
  onChange: (v: T | undefined) => void;
  renderLabel: (v: T) => string;
  allLabel?: string;
  className?: string;
}) {
  const { t } = useTranslation("operations");
  return (
    <Field label={label} className={className}>
      <Select
        value={value ?? ALL}
        onValueChange={(v) => onChange(v === ALL ? undefined : (v as T))}
      >
        <SelectTrigger className="h-9 w-full min-w-[150px] bg-background">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value={ALL}>{allLabel ?? t("all")}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {renderLabel(o)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/* ------------------------------------------------------------ badges */

const TONES: Record<string, string> = {
  gray: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
  blue: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:border-sky-900",
  green: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-900",
  amber: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-900",
  orange: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-900",
  red: "bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-900",
  violet: "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950 dark:text-violet-200 dark:border-violet-900",
};

export type Tone = keyof typeof TONES;

export function Pill({
  tone = "gray",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium",
        TONES[tone] ?? TONES.gray,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function severityTone(s?: string | null): Tone {
  switch (s) {
    case "critical":
      return "red";
    case "high":
      return "orange";
    case "medium":
      return "amber";
    case "low":
      return "blue";
    default:
      return "gray";
  }
}

/* ------------------------------------------------------------ states */

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <Inbox className="h-10 w-10 text-muted-foreground/60" />
      <p className="font-medium">{title}</p>
      {description && (
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      )}
      {action}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  const { t } = useTranslation("operations");
  const message =
    error instanceof Error && error.message ? error.message : t("load_failed");
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
      <AlertTriangle className="h-10 w-10 text-destructive" />
      <p className="font-medium">{t("load_failed")}</p>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          {t("retry")}
        </Button>
      )}
    </div>
  );
}

/** Wraps a table/list with loading, error and empty handling. */
export function DataState({
  isLoading,
  error,
  isEmpty,
  onRetry,
  emptyTitle,
  emptyDescription,
  children,
}: {
  isLoading: boolean;
  error: unknown;
  isEmpty: boolean;
  onRetry?: () => void;
  emptyTitle: string;
  emptyDescription?: string;
  children: React.ReactNode;
}) {
  if (isLoading) return <LoadingRows />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (isEmpty)
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return <>{children}</>;
}

export function Pagination({
  page,
  pages,
  total,
  onPage,
  disabled,
}: {
  page: number;
  pages: number;
  total: number;
  onPage: (p: number) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation("operations");
  const safePages = Math.max(1, pages);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t px-4 py-3 sm:flex-row">
      <span className="text-sm text-muted-foreground">
        {t("total_records", { count: total })}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={t("previous_page")}
          onClick={() => onPage(Math.max(1, page - 1))}
          disabled={disabled || page <= 1}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium">
          {t("page_of", { page, pages: safePages })}
        </span>
        <Button
          variant="outline"
          size="icon"
          aria-label={t("next_page")}
          onClick={() => onPage(Math.min(safePages, page + 1))}
          disabled={disabled || page >= safePages}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function Panel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-lg border bg-background", className)}>
      {children}
    </div>
  );
}

/** Key/value row for detail panes. */
export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(110px,40%)_1fr] gap-2 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

export function osmLink(lat: number, lng: number, zoom = 13) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`;
}

export function OrgName({
  id,
  names,
}: {
  id: number | null | undefined;
  names: Map<number, string>;
}) {
  if (id === null || id === undefined) return <>—</>;
  const name = names.get(id);
  return (
    <span title={`#${id}`}>
      {name ?? `#${id}`}
    </span>
  );
}

export function useOrgNameMap(
  orgs: { id: number; name: string | null }[] | undefined,
) {
  return React.useMemo(() => {
    const m = new Map<number, string>();
    for (const o of orgs ?? []) m.set(o.id, o.name ?? `#${o.id}`);
    return m;
  }, [orgs]);
}

/** Organization picker (by id) with fallback to free-text when the list is empty. */
export function OrgSelect({
  label,
  value,
  onChange,
  orgs,
  className,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  orgs: { id: number; name: string | null }[] | undefined;
  className?: string;
}) {
  const { t } = useTranslation("operations");
  return (
    <Field label={label} className={className}>
      <Select
        value={value !== undefined ? String(value) : ALL}
        onValueChange={(v) => onChange(v === ALL ? undefined : Number(v))}
      >
        <SelectTrigger className="h-9 w-full min-w-[180px] bg-background">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          <SelectItem value={ALL}>{t("all")}</SelectItem>
          {(orgs ?? []).map((o) => (
            <SelectItem key={o.id} value={String(o.id)}>
              {o.name ?? `#${o.id}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

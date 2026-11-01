"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { errorMessage, formatHours, formatMoney, slaState } from "../../lib/format";
import { useOrganizations } from "../../lib/hooks";
import type { Money } from "../../lib/types";

// ---------------------------------------------------------------- layout
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-xl font-bold tracking-tight md:text-2xl">{title}</h1>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function RefreshButton({ onClick, busy }: { onClick: () => void; busy?: boolean }) {
  const { t } = useTranslation("finance");
  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={busy}>
      <RefreshCw className={cn("mr-2 h-4 w-4", busy && "animate-spin")} />
      {t("refresh")}
    </Button>
  );
}

export function Section({
  title,
  actions,
  children,
  className,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">{title}</CardTitle>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function DetailGrid({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{item.label}</dt>
          <dd className="mt-0.5 break-words text-sm">{item.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------------------------------------------------------------- states
export function LoadingState() {
  const { t } = useTranslation("finance");
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      {t("loading")}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation("finance");
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-red-200 bg-red-50 py-10 text-center text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
      <AlertTriangle className="h-5 w-5" />
      <div>
        <p className="font-medium">{t("load_failed")}</p>
        <p className="text-xs opacity-80">{errorMessage(error, t)}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("retry")}
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({ message }: { message?: string }) {
  const { t } = useTranslation("finance");
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
      <Inbox className="h-6 w-6" />
      {message ?? t("no_results")}
    </div>
  );
}

/** Loading / error / empty switch for a query result. Renders children when there is data. */
export function QueryState({
  isLoading,
  error,
  isEmpty,
  onRetry,
  emptyMessage,
  children,
}: {
  isLoading: boolean;
  error: unknown;
  isEmpty: boolean;
  onRetry?: () => void;
  emptyMessage?: string;
  children: React.ReactNode;
}) {
  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (isEmpty) return <EmptyState message={emptyMessage} />;
  return <>{children}</>;
}

export function Pager({
  page,
  pages,
  total,
  onPage,
  busy,
}: {
  page: number;
  pages: number;
  total: number;
  onPage: (page: number) => void;
  busy?: boolean;
}) {
  const { t } = useTranslation("finance");
  const last = Math.max(1, pages);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t pt-3 sm:flex-row">
      <span className="text-sm text-muted-foreground">{t("total_records", { count: total })}</span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          aria-label={t("previous_page")}
          disabled={page <= 1 || busy}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium">{t("page_of", { page, pages: last })}</span>
        <Button
          variant="outline"
          size="sm"
          aria-label={t("next_page")}
          disabled={page >= last || busy}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- badges
const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  requested: "bg-amber-100 text-amber-800 border-amber-200",
  pending_verification: "bg-amber-100 text-amber-800 border-amber-200",
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  quoted: "bg-slate-100 text-slate-700 border-slate-200",
  approved: "bg-blue-100 text-blue-800 border-blue-200",
  issued: "bg-blue-100 text-blue-800 border-blue-200",
  processing: "bg-indigo-100 text-indigo-800 border-indigo-200",
  submitted: "bg-indigo-100 text-indigo-800 border-indigo-200",
  under_review: "bg-indigo-100 text-indigo-800 border-indigo-200",
  disbursed: "bg-indigo-100 text-indigo-800 border-indigo-200",
  paid: "bg-green-100 text-green-800 border-green-200",
  sent: "bg-green-100 text-green-800 border-green-200",
  verified: "bg-green-100 text-green-800 border-green-200",
  settled: "bg-green-100 text-green-800 border-green-200",
  active: "bg-green-100 text-green-800 border-green-200",
  on_hold: "bg-orange-100 text-orange-800 border-orange-200",
  claimed: "bg-orange-100 text-orange-800 border-orange-200",
  failed: "bg-red-100 text-red-800 border-red-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  overdue: "bg-red-100 text-red-800 border-red-200",
  disabled: "bg-slate-200 text-slate-600 border-slate-300",
  cancelled: "bg-slate-200 text-slate-600 border-slate-300",
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation("finance");
  return (
    <Badge variant="outline" className={cn("cursor-default whitespace-nowrap", STATUS_COLORS[status])}>
      {t(`status_${status}`, { defaultValue: status })}
    </Badge>
  );
}

export function SlaBadge({ dueAt, settled }: { dueAt: string; settled: boolean }) {
  const { t } = useTranslation("finance");
  const sla = slaState(dueAt, settled);
  if (sla.level === "done") return <span className="text-xs text-muted-foreground">—</span>;
  const styles = {
    ok: "bg-green-100 text-green-800 border-green-200",
    soon: "bg-amber-100 text-amber-800 border-amber-200",
    overdue: "bg-red-600 text-white border-red-700",
  }[sla.level];
  const label =
    sla.level === "overdue"
      ? t("sla_overdue_by", { time: formatHours(sla.hours) })
      : t("sla_due_in", { time: formatHours(sla.hours) });
  return (
    <Badge variant="outline" className={cn("cursor-default whitespace-nowrap", styles)}>
      {label}
    </Badge>
  );
}

export function MoneyText({
  value,
  currency = "ETB",
  className,
}: {
  value: Money | null | undefined;
  currency?: string;
  className?: string;
}) {
  return <span className={cn("whitespace-nowrap tabular-nums", className)}>{formatMoney(value, currency)}</span>;
}

// ---------------------------------------------------------------- form controls
const CONTROL =
  "border-input dark:bg-input/30 h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50";

export function NativeSelect({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <select className={cn(CONTROL, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(CONTROL, "h-auto min-h-20 py-2", className)} {...props} />;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor} className="text-sm">
        {label}
      </Label>
      {children}
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function FilterBar({ children, onReset }: { children: React.ReactNode; onReset?: () => void }) {
  const { t } = useTranslation("finance");
  return (
    <div className="grid grid-cols-1 items-end gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
      {children}
      {onReset ? (
        <Button variant="ghost" size="sm" onClick={onReset} className="justify-self-start">
          {t("clear_filters")}
        </Button>
      ) : null}
    </div>
  );
}

/** Organization picker (first 100 of the type) with a free-text id fallback. */
export function OrgSelect({
  type,
  value,
  onChange,
  id,
  allowAll = true,
  required,
}: {
  type: "shipper" | "transporter";
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  id?: string;
  allowAll?: boolean;
  required?: boolean;
}) {
  const { t } = useTranslation("finance");
  const { data, isLoading, isError } = useOrganizations(type);
  const items = data?.items ?? [];
  if (isError) {
    // Fallback: type the organization id
    return (
      <input
        id={id}
        className={CONTROL}
        inputMode="numeric"
        placeholder={t("org_id_placeholder")}
        value={value ?? ""}
        onChange={(e) => {
          const n = Number(e.target.value);
          onChange(e.target.value && Number.isFinite(n) && n > 0 ? n : undefined);
        }}
      />
    );
  }
  const known = value === undefined || items.some((o) => o.id === value);
  return (
    <NativeSelect
      id={id}
      value={value ?? ""}
      required={required}
      disabled={isLoading}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
    >
      <option value="">{allowAll ? t("all") : t("select_placeholder")}</option>
      {!known ? <option value={value}>#{value}</option> : null}
      {items.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name || `#${o.id}`} (#{o.id})
        </option>
      ))}
    </NativeSelect>
  );
}

/** Parses a positive integer from an input string; undefined when empty / invalid. */
export function parseId(value: string): number | undefined {
  const n = Number(value.trim());
  return value.trim() && Number.isInteger(n) && n > 0 ? n : undefined;
}

// ---------------------------------------------------------------- confirmation dialog
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel,
  destructive,
  confirmDisabled,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  confirmDisabled?: boolean;
  pending?: boolean;
  onConfirm: () => void;
}) {
  const { t } = useTranslation("finance");
  return (
    <Dialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription asChild><div>{description}</div></DialogDescription> : null}
        </DialogHeader>
        {children ? <div className="space-y-4">{children}</div> : null}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            {t("cancel")}
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            onClick={onConfirm}
            disabled={confirmDisabled || pending}
          >
            {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Toast helpers bound to the finance namespace. */
export function useNotify() {
  const { t } = useTranslation("finance");
  return React.useMemo(
    () => ({
      success: (key: string, opts?: Record<string, unknown>) => toast.success(t(key, opts)),
      error: (err: unknown) => toast.error(errorMessage(err, t)),
    }),
    [t],
  );
}

export function WarningBox({
  title,
  children,
  tone = "warning",
}: {
  title?: string;
  children: React.ReactNode;
  tone?: "warning" | "danger" | "info";
}) {
  const styles = {
    warning: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
    danger: "border-red-400 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200",
    info: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200",
  }[tone];
  return (
    <div className={cn("flex gap-3 rounded-md border p-3 text-sm", styles)} role={tone === "danger" ? "alert" : undefined}>
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}

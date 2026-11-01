"use client";

import { AlertTriangle, Clock, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { formatDuration, prettify, slaInfo } from "../../lib/format";
import { useNow } from "../../lib/hooks";

/* ---------------------------------------------------------------- labels */

/** Translated labels for doc types, subject types, check codes, reasons and statuses (fallback: prettified code). */
export function useVerificationLabels() {
  const { t } = useTranslation("verification");
  const label = (prefix: string, code: string | null | undefined, fallback?: string | null) => {
    if (!code) return "—";
    return t(`${prefix}_${code}`, { defaultValue: fallback || prettify(code) });
  };
  return {
    docType: (code: string | null | undefined) => label("doc_type", code),
    subjectType: (code: string | null | undefined) => label("subject_type", code),
    check: (code: string | null | undefined) => label("check", code),
    reason: (code: string | null | undefined, fallback?: string | null) => label("reason", code, fallback),
    status: (code: string | null | undefined) => label("status", code),
    risk: (code: string | null | undefined) => label("risk", code),
    field: (key: string) => label("field", key),
  };
}

/* ------------------------------------------------------------------ pill */

export function Pill({
  className,
  children,
  title,
}: {
  className?: string;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_STYLES: Record<string, string> = {
  pending_review: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  auto_approved: "bg-teal-100 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300",
  approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  superseded: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const labels = useVerificationLabels();
  if (!status) return null;
  return <Pill className={STATUS_STYLES[status] ?? STATUS_STYLES.superseded}>{labels.status(status)}</Pill>;
}

const RISK_STYLES: Record<string, string> = {
  high: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  low: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
};

export function RiskBadge({ risk }: { risk: string | null | undefined }) {
  const labels = useVerificationLabels();
  if (!risk) return null;
  const Icon = risk === "high" ? ShieldAlert : risk === "low" ? ShieldCheck : ShieldQuestion;
  return (
    <Pill className={RISK_STYLES[risk] ?? RISK_STYLES.medium}>
      <Icon className="h-3 w-3" aria-hidden />
      {labels.risk(risk)}
    </Pill>
  );
}

/** "due in 35 min" / "overdue 2 h" — ticks every 30 s. */
export function SlaBadge({ dueAt, className }: { dueAt: string | null | undefined; className?: string }) {
  const { t } = useTranslation("verification");
  const now = useNow(30_000);
  const { state, minutes } = slaInfo(dueAt, now);
  if (state === "none") return <span className="text-xs text-muted-foreground">—</span>;
  const duration = formatDuration(minutes, t);
  const styles =
    state === "overdue"
      ? "bg-rose-600 text-white dark:bg-rose-700"
      : state === "soon"
        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
        : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
  return (
    <Pill className={cn(styles, className)} title={dueAt ?? undefined}>
      {state === "overdue" ? <AlertTriangle className="h-3 w-3" aria-hidden /> : <Clock className="h-3 w-3" aria-hidden />}
      {state === "overdue" ? t("sla_overdue", { duration }) : t("sla_due_in", { duration })}
    </Pill>
  );
}

/** Chips for failed check codes (max `limit`, then "+N"). */
export function FailedCheckChips({ codes, limit = 3 }: { codes: string[]; limit?: number }) {
  const labels = useVerificationLabels();
  if (codes.length === 0) return null;
  const shown = codes.slice(0, limit);
  const rest = codes.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((code) => (
        <span
          key={code}
          className="inline-flex items-center rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {labels.check(code)}
        </span>
      ))}
      {rest > 0 && (
        <span className="inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] text-muted-foreground">
          +{rest}
        </span>
      )}
    </div>
  );
}

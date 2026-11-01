"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, MinusCircle, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { prettify } from "../../lib/format";
import { isObj } from "../../lib/normalize";
import { CHECK_STATUSES, type CheckResult, type CheckStatus } from "../../lib/types";
import { useVerificationLabels } from "./badges";

const STATUS_META: Record<CheckStatus, { icon: typeof XCircle; cls: string; row: string }> = {
  fail: {
    icon: XCircle,
    cls: "text-rose-600 dark:text-rose-400",
    row: "border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/20",
  },
  warn: {
    icon: AlertTriangle,
    cls: "text-amber-600 dark:text-amber-400",
    row: "border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/20",
  },
  skipped: {
    icon: MinusCircle,
    cls: "text-zinc-400",
    row: "border-zinc-200 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-900/40",
  },
  pass: {
    icon: CheckCircle2,
    cls: "text-emerald-600 dark:text-emerald-400",
    row: "border-zinc-200 dark:border-zinc-800",
  },
};

/** Human-readable check message: translation by code + status, else the API message, else a generic one. */
export function useCheckMessage() {
  const { t } = useTranslation("verification");
  return (check: CheckResult) => {
    const specific = t(`check_${check.code}_${check.status}`, { defaultValue: "" });
    if (specific) return specific;
    if (check.message) return check.message;
    return t(`check_generic_${check.status}`, { defaultValue: check.status });
  };
}

function DetailValue({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted-foreground">—</span>;
    return (
      <span className="flex flex-wrap gap-1">
        {value.map((v, i) => (
          <span key={i} className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
            {typeof v === "object" ? JSON.stringify(v) : String(v)}
          </span>
        ))}
      </span>
    );
  }
  if (isObj(value)) return <span className="font-mono text-[11px]">{JSON.stringify(value)}</span>;
  if (typeof value === "number") return <span className="font-mono">{Number.isInteger(value) ? value : value.toFixed(3)}</span>;
  return <span className="font-mono">{String(value)}</span>;
}

function CheckRow({ check }: { check: CheckResult }) {
  const { t } = useTranslation("verification");
  const labels = useVerificationLabels();
  const message = useCheckMessage()(check);
  const meta = STATUS_META[check.status] ?? STATUS_META.skipped;
  const Icon = meta.icon;
  const details = isObj(check.details) ? Object.entries(check.details).filter(([, v]) => v !== null && v !== undefined && v !== "") : [];
  const showApiMessage = !!check.message && check.message !== message;

  return (
    <li className={cn("rounded-lg border p-2.5", meta.row)}>
      <div className="flex items-start gap-2">
        <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", meta.cls)} aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="text-sm font-medium">{labels.check(check.code)}</span>
            <span className={cn("text-[11px] font-semibold uppercase", meta.cls)}>{t(`check_status_${check.status}`)}</span>
          </div>
          <p className="text-sm text-zinc-700 dark:text-zinc-300">{message}</p>
          {showApiMessage && <p className="text-xs text-muted-foreground">{check.message}</p>}
          {details.length > 0 && (
            <dl className="mt-1.5 space-y-1 text-xs">
              {details.map(([k, v]) => (
                <div key={k} className="flex flex-wrap items-start gap-x-2">
                  <dt className="text-muted-foreground">{t(`detail_${k}`, { defaultValue: prettify(k) })}:</dt>
                  <dd className="min-w-0">
                    <DetailValue value={v} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </li>
  );
}

/** Checks grouped fail → warn → skipped → pass (passes collapsed). */
export function ChecksList({ checks, ranAt }: { checks: CheckResult[]; ranAt?: string | null }) {
  const { t } = useTranslation("verification");
  const [showPass, setShowPass] = useState(false);

  if (checks.length === 0) {
    return <p className="text-sm text-muted-foreground">{ranAt === null ? t("checks_not_run") : t("checks_none")}</p>;
  }

  const groups = CHECK_STATUSES.map((status) => ({ status, items: checks.filter((c) => c.status === status) })).filter(
    (g) => g.items.length > 0,
  );
  const other = checks.filter((c) => !(CHECK_STATUSES as readonly string[]).includes(c.status));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        {groups.map((g) => {
          const meta = STATUS_META[g.status];
          const Icon = meta.icon;
          return (
            <span key={g.status} className={cn("inline-flex items-center gap-1 font-medium", meta.cls)}>
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {g.items.length} {t(`check_status_${g.status}`)}
            </span>
          );
        })}
      </div>
      {groups.map((g) =>
        g.status === "pass" ? (
          <div key={g.status}>
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              aria-expanded={showPass}
            >
              {showPass ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              {t("checks_passed_toggle", { count: g.items.length })}
            </button>
            {showPass && (
              <ul className="mt-2 space-y-2">
                {g.items.map((c, i) => (
                  <CheckRow key={`${c.code}-${i}`} check={c} />
                ))}
              </ul>
            )}
          </div>
        ) : (
          <ul key={g.status} className="space-y-2">
            {g.items.map((c, i) => (
              <CheckRow key={`${c.code}-${i}`} check={c} />
            ))}
          </ul>
        ),
      )}
      {other.length > 0 && (
        <ul className="space-y-2">
          {other.map((c, i) => (
            <CheckRow key={`${c.code}-o-${i}`} check={{ ...c, status: "skipped" }} />
          ))}
        </ul>
      )}
    </div>
  );
}

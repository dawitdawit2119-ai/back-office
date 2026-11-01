"use client";

import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import type {
  KycDocumentStatus,
  OnboardingStatus,
  RequiredDocumentStateValue,
} from "../../server/types";

const STATUS_STYLES: Record<OnboardingStatus, string> = {
  submitted: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  changes_requested: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  documents_required: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  email_unverified: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
};

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function OnboardingStatusBadge({ status }: { status: OnboardingStatus }) {
  const { t } = useTranslation("onboarding");
  return (
    <Pill className={STATUS_STYLES[status] ?? STATUS_STYLES.documents_required}>
      {t(`status_${status}`, { defaultValue: status })}
    </Pill>
  );
}

const DOC_STATE_STYLES: Record<RequiredDocumentStateValue, string> = {
  missing: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300",
  approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  expired: "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
};

export function RequiredDocStateBadge({ state }: { state: RequiredDocumentStateValue }) {
  const { t } = useTranslation("onboarding");
  return (
    <Pill className={DOC_STATE_STYLES[state] ?? DOC_STATE_STYLES.missing}>
      {t(`doc_state_${state}`, { defaultValue: state })}
    </Pill>
  );
}

const DOC_STATUS_STYLES: Record<KycDocumentStatus, string> = {
  pending: DOC_STATE_STYLES.pending,
  approved: DOC_STATE_STYLES.approved,
  in_active: DOC_STATE_STYLES.rejected,
};

export function DocumentStatusBadge({ status }: { status: KycDocumentStatus }) {
  const { t } = useTranslation("onboarding");
  return (
    <Pill className={DOC_STATUS_STYLES[status] ?? DOC_STATE_STYLES.pending}>
      {t(`doc_status_${status}`, { defaultValue: status })}
    </Pill>
  );
}

/** Translated KYC document type (falls back to a prettified key). */
export function useDocumentTypeLabel() {
  const { t } = useTranslation("onboarding");
  return (type: string) =>
    t(`doc_type_${type}`, {
      defaultValue: type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    });
}

export function formatDateTime(value: string | null | undefined, locale: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(locale === "am" ? "am-ET" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "3 d 4 h" style waiting time from an ISO date. */
export function useWaitingLabel() {
  const { t } = useTranslation("onboarding");
  return (since: string | null | undefined) => {
    if (!since) return "—";
    const ms = Date.now() - new Date(since).getTime();
    if (!Number.isFinite(ms) || ms < 0) return "—";
    const hours = Math.floor(ms / 3_600_000);
    if (hours < 1) return t("waiting_under_hour");
    if (hours < 24) return t("waiting_hours", { count: hours });
    return t("waiting_days", { count: Math.floor(hours / 24), hours: hours % 24 });
  };
}

export const textareaClass =
  "flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 min-h-[80px]";

import { ApiError } from "@/lib/api";
import type { Money } from "./types";

/** Payables are due 48h after delivery (backend FINANCE payout SLA). */
export const PAYOUT_SLA_HOURS = 48;

export function toNumber(value: Money | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Integer cents, so sums of many decimals stay exact. */
export function toCents(value: Money | null | undefined): number {
  return Math.round(toNumber(value) * 100);
}

export function formatMoney(value: Money | null | undefined, currency = "ETB"): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = toNumber(value);
  const formatted = n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${formatted}`;
}

export function formatCents(cents: number, currency = "ETB"): string {
  return formatMoney(cents / 100, currency);
}

export function formatPercent(value: Money | null | undefined, fractionAsRate = false): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = toNumber(value) * (fractionAsRate ? 100 : 1);
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 4 })}%`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "2-digit" });
}

/** Today in Africa/Addis_Ababa as YYYY-MM-DD (the backend's reporting day). */
export function todayAddis(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Addis_Ababa",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export type SlaState = {
  level: "ok" | "soon" | "overdue" | "done";
  /** Hours until due (negative when overdue). */
  hours: number;
};

/** SLA indicator for an unpaid payable: overdue, due within 12h ("soon") or ok. */
export function slaState(dueAt: string, settled: boolean, now = Date.now()): SlaState {
  const hours = (new Date(dueAt).getTime() - now) / 3_600_000;
  if (settled) return { level: "done", hours };
  if (hours < 0) return { level: "overdue", hours };
  if (hours <= 12) return { level: "soon", hours };
  return { level: "ok", hours };
}

export function formatHours(hours: number): string {
  const abs = Math.abs(hours);
  if (abs >= 48) return `${Math.floor(abs / 24)}d`;
  if (abs >= 1) return `${Math.floor(abs)}h`;
  return `${Math.max(1, Math.round(abs * 60))}m`;
}

// ---------------------------------------------------------------- errors
export type ErrorInfo = { status?: number; code?: string; message: string };

/**
 * Backend errors look like {"error": "...", "code": "PAYABLE_HAS_OPEN_CLAIM", "status_code": 409}
 * (CustomHTTPException) or FastAPI {"detail": ...}. ApiError keeps the parsed body in `data`.
 */
export function errorInfo(err: unknown): ErrorInfo {
  if (err instanceof ApiError) {
    const data = (err.data ?? {}) as { error?: unknown; code?: unknown; detail?: unknown };
    const code = typeof data.code === "string" ? data.code : undefined;
    let message = err.message;
    if (typeof data.error === "string" && data.error) message = data.error;
    else if (typeof data.detail === "string" && data.detail) message = data.detail;
    return { status: err.status, code, message };
  }
  if (err instanceof Error) return { message: err.message };
  return { message: String(err) };
}

/** Error codes that have their own translated explanation (key: `err_<code lowercase>`). */
export const KNOWN_ERROR_CODES = [
  "PAYABLE_HAS_OPEN_CLAIM",
  "PAYABLE_NOT_PENDING",
  "PAYABLE_NOT_HOLDABLE",
  "PAYABLE_NOT_ON_HOLD",
  "PAYABLE_IN_PAYOUT",
  "PAYABLE_NOT_APPROVED",
  "FOUR_EYES_VIOLATION",
  "PAYOUT_PROCESSING",
  "PAYOUT_NOT_PENDING",
  "PAYOUT_NOT_SUBMITTABLE",
  "PAYOUT_NOT_BATCHABLE",
  "PAYOUT_ACCOUNT_MISSING",
  "PAYOUT_ACCOUNT_NOT_VERIFIED",
  "PAYOUT_ACCOUNT_METHOD_MISMATCH",
  "PAYOUT_ACCOUNT_DUPLICATE",
  "PAYOUT_ACCOUNT_NOT_PENDING",
  "PAYOUT_METHOD_REQUIRED",
  "PAYOUT_PROVIDER_UNAVAILABLE",
  "DESTINATION_OVERRIDE_NOTE_REQUIRED",
  "DESTINATION_MULTIPLE_TRANSPORTERS",
  "MOCK_PAYOUT_DISABLED",
  "NOTHING_TO_BATCH",
  "BANK_BATCH_STALE",
  "BATCH_MIXED_CURRENCY",
  "FUEL_ADVANCE_LIMIT_EXCEEDED",
  "FUEL_ADVANCE_NOT_REQUESTED",
  "FUEL_ADVANCE_NOT_APPROVED",
  "INVOICE_NOT_DRAFT",
  "INVOICE_ALREADY_PAID",
  "INVOICE_NOT_ISSUED",
  "INSURANCE_CANCELLED",
  "INVALID_INSURANCE_STATUS",
] as const;

type TFn = (key: string, opts?: Record<string, unknown>) => unknown;

/** Translated, human message for an API error (falls back to the server text). */
export function errorMessage(err: unknown, t: TFn): string {
  const info = errorInfo(err);
  if (info.code && (KNOWN_ERROR_CODES as readonly string[]).includes(info.code)) {
    return String(t(`err_${info.code.toLowerCase()}`));
  }
  if (info.status === 403) return String(t("err_forbidden"));
  return info.message || String(t("err_generic"));
}

/** Positive decimal with up to 2 fraction digits. */
export const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;

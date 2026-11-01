/**
 * Tolerant readers for response shapes the contract describes only in prose
 * (stats, settings list, related records, 409 bodies). Everything is `unknown` in,
 * typed out, so a slightly different backend key never crashes the page.
 */
import { ApiError } from "@/lib/api";
import {
  DEFAULT_MIN_COMPLETED_SHIPMENTS,
  DEFAULT_MODE,
  DEFAULT_SPOT_CHECK_RATE,
  defaultSlaHours,
} from "./constants";
import {
  DOC_TYPES,
  RULE_MODES,
  type CheckResult,
  type RuleMode,
  type ShadowAgreement,
  type VerificationItem,
  type VerificationListResponse,
  type VerificationSetting,
  type VerificationStats,
} from "./types";

type Obj = Record<string, unknown>;

export function isObj(v: unknown): v is Obj {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function firstNum(o: Obj, keys: string[]): number | null {
  for (const k of keys) {
    const n = num(o[k]);
    if (n !== null) return n;
  }
  return null;
}

/** 0..1 rate; a value > 1 is read as a percentage. */
function rate(v: number | null): number | null {
  if (v === null) return null;
  return v > 1 ? v / 100 : v;
}

/* ------------------------------------------------------------------ list */

export function normalizeList(raw: unknown): VerificationListResponse {
  if (Array.isArray(raw)) return { items: raw as VerificationItem[], total: raw.length, page: 1, pages: 1 };
  if (!isObj(raw)) return { items: [], total: 0, page: 1, pages: 1 };
  const items = (Array.isArray(raw.items) ? raw.items : Array.isArray(raw.data) ? raw.data : []) as VerificationItem[];
  const total = num(raw.total) ?? items.length;
  const perPage = num(raw.per_page) ?? (items.length || 20);
  const pages = num(raw.pages) ?? Math.max(1, Math.ceil(total / Math.max(1, perPage)));
  return { items, total, page: num(raw.page) ?? 1, per_page: perPage, pages };
}

/* ----------------------------------------------------------------- stats */

function readAgreement(docType: string, v: unknown): ShadowAgreement {
  if (!isObj(v)) {
    return { doc_type: docType, rate: rate(num(v)), decisions: null, agreed: null };
  }
  const decisions = firstNum(v, ["decisions", "total", "count", "decided", "n"]);
  const agreed = firstNum(v, ["agreed", "agreements", "agree", "approved"]);
  let r = rate(firstNum(v, ["agreement_rate", "rate", "agreement", "agreement_pct", "pct"]));
  if (r === null && decisions && agreed !== null) r = agreed / decisions;
  return { doc_type: docType, rate: r, decisions, agreed };
}

export function normalizeStats(raw: unknown): VerificationStats {
  const o: Obj = isObj(raw) ? raw : {};
  const counts: Obj = isObj(o.counts) ? o.counts : isObj(o.by_status) ? o.by_status : {};
  const tabs: Obj = isObj(o.tabs) ? o.tabs : isObj(o.by_tab) ? o.by_tab : {};

  const pending =
    firstNum(o, ["pending", "pending_review"]) ??
    firstNum(counts, ["pending_review", "pending"]) ??
    firstNum(tabs, ["queue"]);
  const overdue = firstNum(o, ["overdue", "overdue_count"]) ?? firstNum(counts, ["overdue"]);
  const spotChecks = firstNum(o, ["spot_checks"]) ?? firstNum(tabs, ["spot_checks"]);

  let avgMinutes = firstNum(o, ["avg_time_to_decision_minutes", "avg_decision_minutes", "avg_minutes_to_decision"]);
  if (avgMinutes === null) {
    const s = firstNum(o, ["avg_time_to_decision_seconds", "avg_decision_seconds"]);
    if (s !== null) avgMinutes = s / 60;
  }
  if (avgMinutes === null) {
    const h = firstNum(o, ["avg_time_to_decision_hours", "avg_decision_hours"]);
    if (h !== null) avgMinutes = h * 60;
  }
  if (avgMinutes === null && isObj(o.avg_time_to_decision)) {
    const a = o.avg_time_to_decision;
    const m = firstNum(a, ["minutes"]);
    const s = firstNum(a, ["seconds"]);
    const h = firstNum(a, ["hours"]);
    avgMinutes = m ?? (s !== null ? s / 60 : h !== null ? h * 60 : null);
  }
  if (avgMinutes === null) {
    // Bare `avg_time_to_decision` is read as seconds (the common backend unit).
    const s = num(o.avg_time_to_decision);
    if (s !== null) avgMinutes = s / 60;
  }

  const autoRate = rate(firstNum(o, ["auto_approval_rate", "auto_approve_rate", "auto_approved_rate"]));

  const shadow: Record<string, ShadowAgreement> = {};
  const rawShadow = o.shadow_agreement ?? o.shadow_agreement_by_doc_type ?? o.agreement;
  if (Array.isArray(rawShadow)) {
    for (const entry of rawShadow) {
      if (isObj(entry) && typeof entry.doc_type === "string") {
        shadow[entry.doc_type] = readAgreement(entry.doc_type, entry);
      }
    }
  } else if (isObj(rawShadow)) {
    for (const [docType, v] of Object.entries(rawShadow)) shadow[docType] = readAgreement(docType, v);
  }

  return {
    pending,
    overdue,
    spot_checks: spotChecks,
    avg_decision_minutes: avgMinutes,
    auto_approval_rate: autoRate,
    shadow_agreement: shadow,
  };
}

/* -------------------------------------------------------------- settings */

function readMode(v: unknown): RuleMode {
  return (RULE_MODES as readonly string[]).includes(String(v)) ? (v as RuleMode) : DEFAULT_MODE;
}

export function defaultSetting(docType: string): VerificationSetting {
  return {
    doc_type: docType,
    mode: DEFAULT_MODE,
    spot_check_rate: DEFAULT_SPOT_CHECK_RATE,
    min_completed_shipments: DEFAULT_MIN_COMPLETED_SHIPMENTS,
    sla_hours: defaultSlaHours(docType),
    is_default: true,
  };
}

function readSetting(docType: string, o: Obj): VerificationSetting {
  const d = defaultSetting(docType);
  return {
    doc_type: docType,
    mode: readMode(o.mode),
    spot_check_rate: rate(num(o.spot_check_rate)) ?? d.spot_check_rate,
    min_completed_shipments: num(o.min_completed_shipments) ?? d.min_completed_shipments,
    sla_hours: num(o.sla_hours) ?? d.sla_hours,
    is_default: false,
  };
}

/** Server rows merged over defaults for every known doc type (server order kept, unknown types appended). */
export function normalizeSettings(raw: unknown): VerificationSetting[] {
  const rows: Obj[] = Array.isArray(raw)
    ? raw.filter(isObj)
    : isObj(raw) && Array.isArray(raw.items)
      ? raw.items.filter(isObj)
      : isObj(raw) && Array.isArray(raw.settings)
        ? raw.settings.filter(isObj)
        : [];
  const byType = new Map<string, VerificationSetting>();
  for (const row of rows) {
    if (typeof row.doc_type === "string") byType.set(row.doc_type, readSetting(row.doc_type, row));
  }
  const out: VerificationSetting[] = DOC_TYPES.map((dt) => byType.get(dt) ?? defaultSetting(dt));
  for (const [dt, s] of byType) if (!(DOC_TYPES as readonly string[]).includes(dt)) out.push(s);
  return out;
}

/* --------------------------------------------------------------- checks */

export function failedCodes(item: { failed_checks?: string[] | null; checks?: CheckResult[] | null }): string[] {
  if (Array.isArray(item.failed_checks) && item.failed_checks.length > 0) return item.failed_checks;
  return (item.checks ?? []).filter((c) => c.status === "fail").map((c) => c.code);
}

export function warnCount(checks: CheckResult[] | null | undefined): number {
  return (checks ?? []).filter((c) => c.status === "warn").length;
}

/**
 * Failing checks from a 409 CHECKS_FAILING body. Accepts `failed_checks` (codes or check objects)
 * or `checks` (filtered to fail), at the top level, under `detail`, or under `details`/`data`.
 */
export function checksFromConflict(err: unknown): CheckResult[] {
  if (!(err instanceof ApiError)) return [];
  const candidates: Obj[] = [];
  const body = err.data;
  if (isObj(body)) {
    candidates.push(body);
    for (const k of ["detail", "details", "data"]) if (isObj(body[k])) candidates.push(body[k] as Obj);
  }
  for (const c of candidates) {
    const list = Array.isArray(c.failed_checks) ? c.failed_checks : Array.isArray(c.checks) ? c.checks : null;
    if (!list) continue;
    const out: CheckResult[] = [];
    for (const entry of list) {
      if (typeof entry === "string") out.push({ code: entry, status: "fail" });
      else if (isObj(entry) && typeof entry.code === "string") {
        const status = (entry.status as CheckResult["status"]) ?? "fail";
        if (status === "fail") {
          out.push({
            code: entry.code,
            status,
            message: typeof entry.message === "string" ? entry.message : null,
            details: isObj(entry.details) ? entry.details : null,
          });
        }
      }
    }
    if (out.length) return out;
  }
  return [];
}

/* -------------------------------------------------------------- related */

export type RelatedContainer = { number: string; gross_weight_kg: number | null };

function containerFrom(v: unknown): RelatedContainer | null {
  if (typeof v === "string") return { number: v, gross_weight_kg: null };
  if (!isObj(v)) return null;
  const number = [v.container_number, v.number, v.container_no, v.code].find(
    (x): x is string => typeof x === "string" && x.length > 0,
  );
  if (!number) return null;
  return {
    number,
    gross_weight_kg: firstNum(v, ["gross_weight_kg", "gross_weight", "weight_kg", "weight"]),
  };
}

/** The ship's containers from `related` (`containers`, `ship.containers`, or `ship_containers`). */
export function relatedContainers(related: unknown): RelatedContainer[] | null {
  if (!isObj(related)) return null;
  const ship = isObj(related.ship) ? related.ship : null;
  const list = [related.containers, ship?.containers, related.ship_containers].find(Array.isArray) as
    | unknown[]
    | undefined;
  if (!list) return null;
  return list.map(containerFrom).filter((c): c is RelatedContainer => c !== null);
}

export type RelatedPayment = {
  id: number | null;
  total: number | null;
  currency: string;
  created_at: string | null;
  reference_id: string | null;
};

/** Payment info from `related` (`payment.total`, `payment_total`, ...). */
export function relatedPayment(related: unknown): RelatedPayment | null {
  if (!isObj(related)) return null;
  const p = isObj(related.payment) ? related.payment : null;
  const total = (p ? firstNum(p, ["total", "amount", "total_amount", "commission_amount"]) : null) ?? firstNum(related, ["payment_total", "payment_amount"]);
  if (total === null && !p) return null;
  return {
    id: p ? num(p.id) : null,
    total,
    currency: (p && typeof p.currency === "string" ? p.currency : null) ?? "ETB",
    created_at: p && typeof p.created_at === "string" ? p.created_at : null,
    reference_id: p && typeof p.reference_id === "string" ? p.reference_id : null,
  };
}

/** Keys of `related` already rendered by a dedicated block. */
export const RELATED_HANDLED_KEYS = ["containers", "ship_containers", "payment", "payment_total", "payment_amount"];

export function asStringList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  if (typeof v === "string") return v.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
  return [];
}

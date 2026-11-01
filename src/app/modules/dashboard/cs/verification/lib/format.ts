import { ApiError } from "@/lib/api";
import {
  ASSIGNED_FILTERS,
  TABS,
  type AssignedFilter,
  type VerificationListParams,
  type VerificationTab,
} from "./types";

/** Loose t() type so both react-i18next and i18next t functions fit. */
export type TFn = (key: string, opts?: Record<string, unknown>) => unknown;

/* ------------------------------------------------------------- durations */

/** "35 min" / "2 h 10 min" / "3 d 4 h" from minutes (translated units). */
export function formatDuration(minutes: number, t: TFn): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} ${String(t("unit_min"))}`;
  const h = Math.floor(m / 60);
  if (h < 24) {
    const rest = m % 60;
    const uh = String(t("unit_hour"));
    return rest && h < 10 ? `${h} ${uh} ${rest} ${String(t("unit_min"))}` : `${h} ${uh}`;
  }
  const d = Math.floor(h / 24);
  const rh = h % 24;
  const ud = String(t("unit_day"));
  return rh ? `${d} ${ud} ${rh} ${String(t("unit_hour"))}` : `${d} ${ud}`;
}

export type SlaState = "none" | "ok" | "soon" | "overdue";

export function slaInfo(dueAt: string | null | undefined, now: number): { state: SlaState; minutes: number } {
  if (!dueAt) return { state: "none", minutes: 0 };
  const due = new Date(dueAt).getTime();
  if (!Number.isFinite(due)) return { state: "none", minutes: 0 };
  const diffMin = (due - now) / 60_000;
  if (diffMin < 0) return { state: "overdue", minutes: -diffMin };
  return { state: diffMin <= 60 ? "soon" : "ok", minutes: diffMin };
}

export function formatDateTime(value: string | null | undefined, locale: string): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(locale === "am" ? "am-ET" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPercent(rate: number | null | undefined, digits = 1): string {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return "—";
  return `${(rate * 100).toFixed(digits).replace(/\.0+$/, "")}%`;
}

export function formatEtb(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `ETB ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/* ------------------------------------------------------------ file kind */

const IMAGE_EXTS = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "heic", "heif"];

export type PreviewKind = "image" | "pdf" | "other";

/** Image / PDF / other from an explicit ext or content type, else from the URL path (query stripped). */
export function previewKind(url: string | null | undefined, ext?: string | null, contentType?: string | null): PreviewKind {
  const ct = (contentType ?? "").toLowerCase();
  if (ct.startsWith("image/")) return "image";
  if (ct === "application/pdf") return "pdf";
  let e = (ext ?? "").replace(/^\./, "").toLowerCase();
  if (!e && url) {
    try {
      const path = new URL(url, "http://x").pathname;
      e = (path.split(".").pop() ?? "").toLowerCase();
    } catch {
      e = "";
    }
  }
  if (IMAGE_EXTS.includes(e)) return "image";
  if (e === "pdf") return "pdf";
  return "other";
}

/* --------------------------------------------------------------- errors */

export function errorMessage(err: unknown, t: TFn): string {
  if (err instanceof ApiError) {
    if (err.code) {
      const known = String(t(`err_${err.code.toLowerCase()}`, { defaultValue: "" }));
      if (known) return known;
    }
    if (err.status === 403) return String(t("err_forbidden"));
    if (err.status === 404) return String(t("err_not_found"));
    return err.message || String(t("err_generic"));
  }
  return String(t("err_generic"));
}

/* -------------------------------------------------------------- filters */

export type QueueFilters = {
  tab: VerificationTab;
  doc_type: string;
  subject_type: string;
  risk_level: string;
  assigned: AssignedFilter;
  organization_id: string;
  overdue: boolean;
  search: string;
};

export const DEFAULT_FILTERS: QueueFilters = {
  tab: "queue",
  doc_type: "",
  subject_type: "",
  risk_level: "",
  assigned: "any",
  organization_id: "",
  overdue: false,
  search: "",
};

export function filtersFromSearch(sp: { get(key: string): string | null } | null): QueueFilters {
  if (!sp) return DEFAULT_FILTERS;
  const tab = sp.get("tab");
  const assigned = sp.get("assigned");
  return {
    tab: (TABS as readonly string[]).includes(tab ?? "") ? (tab as VerificationTab) : "queue",
    doc_type: sp.get("doc_type") ?? "",
    subject_type: sp.get("subject_type") ?? "",
    risk_level: sp.get("risk_level") ?? "",
    assigned: (ASSIGNED_FILTERS as readonly string[]).includes(assigned ?? "") ? (assigned as AssignedFilter) : "any",
    organization_id: sp.get("organization_id") ?? "",
    overdue: sp.get("overdue") === "true",
    search: sp.get("search") ?? "",
  };
}

/** Only non-default values, so URLs stay short. */
export function filtersToSearch(f: QueueFilters): URLSearchParams {
  const qs = new URLSearchParams();
  if (f.tab !== "queue") qs.set("tab", f.tab);
  if (f.doc_type) qs.set("doc_type", f.doc_type);
  if (f.subject_type) qs.set("subject_type", f.subject_type);
  if (f.risk_level) qs.set("risk_level", f.risk_level);
  if (f.assigned !== "any") qs.set("assigned", f.assigned);
  if (f.organization_id) qs.set("organization_id", f.organization_id);
  if (f.overdue) qs.set("overdue", "true");
  if (f.search.trim()) qs.set("search", f.search.trim());
  return qs;
}

export function filtersToParams(f: QueueFilters): VerificationListParams {
  const org = Number(f.organization_id);
  return {
    tab: f.tab,
    doc_type: f.doc_type || undefined,
    subject_type: f.subject_type || undefined,
    risk_level: f.risk_level || undefined,
    assigned: f.assigned,
    organization_id: Number.isFinite(org) && org > 0 ? org : undefined,
    overdue: f.overdue || undefined,
    search: f.search.trim() || undefined,
  };
}

export function reviewHref(id: number, f: QueueFilters): string {
  const qs = filtersToSearch(f);
  qs.set("id", String(id));
  return `/dashboard/cs/verification/review?${qs}`;
}

export function queueHref(f: QueueFilters): string {
  const qs = filtersToSearch(f).toString();
  return `/dashboard/cs/verification${qs ? `?${qs}` : ""}`;
}

/** Prettified fallback for an unknown code ("bill_of_lading" → "Bill of lading"). */
export function prettify(code: string): string {
  const s = code.replace(/_/g, " ").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : code;
}

/** True when the keyboard event comes from somewhere the user is typing. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return !!target.closest("[role='combobox'],[role='listbox'],[role='dialog'],[role='alertdialog']");
}

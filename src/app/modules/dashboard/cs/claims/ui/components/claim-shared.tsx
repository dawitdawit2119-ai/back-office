"use client";

import { useTranslation } from "react-i18next";
import { Pill, type Tone } from "../../../operations/ui/components/shared";
import type { ClaimStatus, IncidentStatus } from "../../server/types";

const INCIDENT_STATUS_TONE: Record<IncidentStatus, Tone> = {
  open: "orange",
  investigating: "blue",
  resolved: "green",
  closed: "gray",
};

const CLAIM_STATUS_TONE: Record<ClaimStatus, Tone> = {
  draft: "gray",
  submitted: "amber",
  under_review: "blue",
  approved: "green",
  rejected: "red",
  settled: "violet",
};

export function IncidentStatusPill({ status }: { status: IncidentStatus }) {
  const { t } = useTranslation("claims");
  return <Pill tone={INCIDENT_STATUS_TONE[status] ?? "gray"}>{t(`incident_status_${status}`)}</Pill>;
}

export function ClaimStatusPill({ status }: { status: ClaimStatus }) {
  const { t } = useTranslation("claims");
  return <Pill tone={CLAIM_STATUS_TONE[status] ?? "gray"}>{t(`claim_status_${status}`)}</Pill>;
}

export type TimelineEntry = { at: string; label: string; detail?: string | null; tone?: Tone };

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  const sorted = [...entries].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  const dot: Record<string, string> = {
    green: "bg-emerald-500",
    red: "bg-red-500",
    amber: "bg-amber-500",
    blue: "bg-sky-500",
    violet: "bg-violet-500",
    orange: "bg-orange-500",
    gray: "bg-slate-400",
  };
  return (
    <ol className="relative ml-2 space-y-4 border-l pl-5">
      {sorted.map((e, i) => (
        <li key={`${e.at}-${i}`} className="relative">
          <span
            className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-background ${dot[e.tone ?? "gray"] ?? dot.gray}`}
          />
          <div className="text-sm font-medium">{e.label}</div>
          <div className="text-xs text-muted-foreground">
            {new Date(e.at).toLocaleString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
          {e.detail && <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{e.detail}</p>}
        </li>
      ))}
    </ol>
  );
}

"use client";

import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Ship lifecycle (src/domain/ship_status.py). */
export const SHIP_STATUS_FLOW = [
  "created",
  "price_requested",
  "priced",
  "accepted_by_shipper",
  "allocated",
  "ready_for_pickup",
  "in_transit",
  "completed",
] as const;

/** Ship item lifecycle. */
export const SHIP_ITEM_STATUS_FLOW = [
  "created",
  "priced",
  "accepted_by_shipper",
  "started",
  "picked_up",
  "delivered",
] as const;

export type ShipStatus = (typeof SHIP_STATUS_FLOW)[number];

const norm = (s?: string | null) => (s || "").toString().toLowerCase();

/** CS can still build / edit ship items. */
export const isPricingStage = (s?: string | null) =>
  ["created", "price_requested"].includes(norm(s));

/** The shipper has accepted: execution phase. */
export const isExecutionStage = (s?: string | null) =>
  [
    "accepted_by_shipper",
    "allocated",
    "ready_for_pickup",
    "in_transit",
    "delivered",
    "completed",
  ].includes(norm(s));

/** Ship items in these statuses can be edited / deleted (backend RESTRICTED_STATUSES). */
export const isShipItemEditable = (s?: string | null) =>
  !s || ["created", "priced"].includes(norm(s));

const SHIP_STATUS_CLASS: Record<string, string> = {
  created:
    "bg-zinc-50 text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
  price_requested:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  priced:
    "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
  accepted_by_shipper:
    "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-800",
  rejected_by_shipper:
    "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800",
  allocated:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800",
  ready_for_pickup:
    "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800",
  in_transit:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  delivered:
    "bg-brand-primary/10 text-brand-primary border-brand-primary/20",
  completed:
    "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900",
};

const ITEM_STATUS_CLASS: Record<string, string> = {
  created: SHIP_STATUS_CLASS.created,
  priced: SHIP_STATUS_CLASS.priced,
  accepted_by_shipper: SHIP_STATUS_CLASS.accepted_by_shipper,
  rejected_by_shipper: SHIP_STATUS_CLASS.rejected_by_shipper,
  started: SHIP_STATUS_CLASS.allocated,
  picked_up: SHIP_STATUS_CLASS.in_transit,
  delivered:
    "bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:border-emerald-500",
};

export function useShipStatusLabel() {
  const { t } = useTranslation("pricing");
  return {
    ship: (s?: string | null) =>
      s ? t(`ship_status_${norm(s)}`, { defaultValue: norm(s).replace(/_/g, " ") }) : "—",
    item: (s?: string | null) =>
      s ? t(`item_status_${norm(s)}`, { defaultValue: norm(s).replace(/_/g, " ") }) : "—",
  };
}

export function ShipStatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const label = useShipStatusLabel();
  return (
    <Badge
      variant="outline"
      className={cn(
        "whitespace-nowrap",
        SHIP_STATUS_CLASS[norm(status)] ?? SHIP_STATUS_CLASS.created,
        className,
      )}
    >
      {label.ship(status)}
    </Badge>
  );
}

export function ShipItemStatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const label = useShipStatusLabel();
  if (!status) return <span className="text-muted-foreground text-xs">—</span>;
  return (
    <Badge
      variant="outline"
      className={cn(
        "whitespace-nowrap",
        ITEM_STATUS_CLASS[norm(status)] ?? ITEM_STATUS_CLASS.created,
        className,
      )}
    >
      {label.item(status)}
    </Badge>
  );
}

/** Horizontal progress through the ship lifecycle. */
export function ShipStatusStepper({ status }: { status?: string | null }) {
  const label = useShipStatusLabel();
  const current = norm(status) === "delivered" ? "completed" : norm(status);
  const idx = SHIP_STATUS_FLOW.indexOf(current as ShipStatus);
  return (
    <ol className="flex w-full items-start gap-1 overflow-x-auto pb-1">
      {SHIP_STATUS_FLOW.map((s, i) => {
        const done = idx >= 0 && i < idx;
        const active = i === idx;
        return (
          <li key={s} className="flex min-w-[72px] flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              <div
                className={cn(
                  "h-0.5 flex-1",
                  i === 0 ? "bg-transparent" : done || active ? "bg-brand-primary" : "bg-zinc-200 dark:bg-zinc-800",
                )}
              />
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold",
                  done && "border-brand-primary bg-brand-primary text-white",
                  active && "border-brand-primary bg-brand-primary/10 text-brand-primary ring-2 ring-brand-primary/30",
                  !done && !active && "border-zinc-200 bg-white text-zinc-400 dark:border-zinc-700 dark:bg-zinc-900",
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <div
                className={cn(
                  "h-0.5 flex-1",
                  i === SHIP_STATUS_FLOW.length - 1 ? "bg-transparent" : done ? "bg-brand-primary" : "bg-zinc-200 dark:bg-zinc-800",
                )}
              />
            </div>
            <span
              className={cn(
                "text-center text-[10px] leading-tight",
                active ? "font-bold text-brand-primary" : "text-zinc-500 dark:text-zinc-400",
              )}
            >
              {label.ship(s)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

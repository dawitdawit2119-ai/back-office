"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Flag,
  Loader2,
  MapPin,
  Plus,
  Satellite,
  Timer,
  User,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  useCreateMilestone,
  useShipEta,
  useShipMilestones,
} from "../../server/hooks/use-marketplace";
import { getApiErrorInfo } from "../../server/api-error";
import {
  MANUAL_MILESTONE_TYPES,
  type MilestoneType,
} from "../../server/marketplace-types";
import { formatDateTime } from "./format";
import { ShipItemStatusBadge } from "./ship-status";

export interface MilestoneShipItemOption {
  id: number;
  label: string;
  status?: string;
}

const TYPE_CLASS: Record<string, string> = {
  customs_cleared: "bg-emerald-500",
  customs_hold: "bg-red-500",
  gate_out: "bg-indigo-500",
  picked_up: "bg-blue-500",
  delivered: "bg-emerald-600",
  entered: "bg-zinc-400",
  exited: "bg-zinc-400",
  manual: "bg-amber-500",
};

export function ShipmentMilestonesCard({
  shipId,
  shipItems,
}: {
  shipId: string;
  shipItems: MilestoneShipItemOption[];
}) {
  const { t } = useTranslation("pricing");
  const milestones = useShipMilestones(shipId);
  const eta = useShipEta(shipId);
  const createMilestone = useCreateMilestone(shipId);

  const [open, setOpen] = useState(false);
  const [itemId, setItemId] = useState<string>("");
  const [type, setType] = useState<MilestoneType>("customs_cleared");
  const [occurredAt, setOccurredAt] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const itemLabel = useMemo(() => {
    const m = new Map<number, string>();
    shipItems.forEach((i) => m.set(i.id, i.label));
    return m;
  }, [shipItems]);

  const sorted = useMemo(
    () =>
      [...(milestones.data ?? [])].sort(
        (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime(),
      ),
    [milestones.data],
  );

  const openDialog = () => {
    setItemId(shipItems[0] ? String(shipItems[0].id) : "");
    setType("customs_cleared");
    setOccurredAt("");
    setNote("");
    setFormError(null);
    setOpen(true);
  };

  const submit = () => {
    if (!itemId) {
      setFormError(t("milestone_item_required"));
      return;
    }
    if (type === "manual" && !note.trim()) {
      setFormError(t("milestone_note_required"));
      return;
    }
    let occurred: string | undefined;
    if (occurredAt) {
      const d = new Date(occurredAt);
      if (Number.isNaN(d.getTime())) {
        setFormError(t("invalid_date"));
        return;
      }
      if (d.getTime() > Date.now() + 5 * 60_000) {
        setFormError(t("milestone_future"));
        return;
      }
      occurred = d.toISOString();
    }
    setFormError(null);
    createMilestone.mutate(
      {
        ship_item_id: Number(itemId),
        type,
        occurred_at: occurred,
        note: note.trim() || undefined,
      },
      { onSuccess: () => setOpen(false) },
    );
  };

  return (
    <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Flag className="h-5 w-5 text-brand-primary" />
            {t("milestones_title")}
          </CardTitle>
          <Button size="sm" variant="outline" onClick={openDialog} disabled={shipItems.length === 0}>
            <Plus className="h-4 w-4 mr-1" />
            {t("add_milestone")}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* ETA per item */}
        <div className="space-y-2">
          <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500">
            <Timer className="h-3.5 w-3.5" />
            {t("eta_title")}
          </h4>
          {eta.isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
          ) : eta.isError ? (
            <p className="text-sm text-red-600">{getApiErrorInfo(eta.error, t("eta_failed")).message}</p>
          ) : (eta.data ?? []).length === 0 ? (
            <p className="text-sm text-zinc-500">{t("eta_none")}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {(eta.data ?? []).map((e) => (
                <div
                  key={e.ship_item_id}
                  className={cn(
                    "rounded-lg border p-3 text-xs space-y-1",
                    e.late && "border-red-200 bg-red-50/60 dark:border-red-900 dark:bg-red-950/30",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">
                      {itemLabel.get(e.ship_item_id) ?? `#${e.ship_item_id}`}
                    </span>
                    <ShipItemStatusBadge status={e.status} className="text-[10px]" />
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-zinc-600 dark:text-zinc-400">
                    <span>
                      {t("eta")}: <b>{formatDateTime(e.eta)}</b>
                    </span>
                    <span>
                      {t("delivery_date")}: {formatDateTime(e.delivery_date)}
                    </span>
                    {e.remaining_km != null && (
                      <span>{t("remaining_km", { km: Math.round(e.remaining_km) })}</span>
                    )}
                    {e.method && <span>{t(`eta_method_${e.method}`)}</span>}
                    {e.confidence != null && (
                      <span>
                        {t("confidence")}: {Math.round(e.confidence * 100)}%
                      </span>
                    )}
                  </div>
                  {e.late && (
                    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-[10px]">
                      {t("late")}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            {t("timeline")}
          </h4>
          {milestones.isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
          ) : milestones.isError ? (
            <p className="text-sm text-red-600">
              {getApiErrorInfo(milestones.error, t("milestones_failed")).message}
            </p>
          ) : sorted.length === 0 ? (
            <p className="text-sm text-zinc-500">{t("milestones_none")}</p>
          ) : (
            <ol className="relative ml-2 border-l border-zinc-200 dark:border-zinc-800 space-y-4">
              {sorted.map((m) => (
                <li key={m.id} className="ml-4">
                  <span
                    className={cn(
                      "absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-zinc-950",
                      TYPE_CLASS[m.type] ?? "bg-zinc-400",
                    )}
                  />
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium">
                      {t(`milestone_${m.type}`)}
                      {m.geofence_name ? ` · ${m.geofence_name}` : ""}
                    </span>
                    <Badge variant="outline" className="h-5 text-[10px] gap-1">
                      {m.source === "gps" ? <Satellite className="h-3 w-3" /> : m.source === "manual" ? <User className="h-3 w-3" /> : null}
                      {t(`source_${m.source}`)}
                    </Badge>
                    <span className="text-xs text-zinc-500">
                      {itemLabel.get(m.ship_item_id) ?? `#${m.ship_item_id}`}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">{formatDateTime(m.occurred_at)}</p>
                  {m.note && <p className="mt-1 text-xs text-zinc-700 dark:text-zinc-300">{m.note}</p>}
                  {m.latitude != null && m.longitude != null && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-zinc-400">
                      <MapPin className="h-3 w-3" />
                      {m.latitude.toFixed(4)}, {m.longitude.toFixed(4)}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("add_milestone")}</DialogTitle>
            <DialogDescription>{t("add_milestone_description")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("ship_item")}</Label>
              <Select value={itemId} onValueChange={setItemId}>
                <SelectTrigger>
                  <SelectValue placeholder={t("select_ship_item")} />
                </SelectTrigger>
                <SelectContent>
                  {shipItems.map((i) => (
                    <SelectItem key={i.id} value={String(i.id)}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("milestone_type")}</Label>
              <Select value={type} onValueChange={(v) => setType(v as MilestoneType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MANUAL_MILESTONE_TYPES.map((mt) => (
                    <SelectItem key={mt} value={mt}>
                      {t(`milestone_${mt}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="milestone-occurred">{t("occurred_at")}</Label>
              <Input
                id="milestone-occurred"
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
              />
              <p className="text-[11px] text-zinc-500">{t("occurred_at_hint")}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="milestone-note">{t("note")}</Label>
              <textarea
                id="milestone-note"
                maxLength={500}
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={submit}
              disabled={createMilestone.isPending}
              className="bg-brand-primary hover:bg-brand-primary/90 text-white"
            >
              {createMilestone.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

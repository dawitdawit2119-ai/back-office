"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Check, ExternalLink, FileWarning, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAcknowledgeAlert, useAlerts, useOrganizations } from "../../server/hooks";
import {
  ALERT_TYPES,
  SEVERITIES,
  type AlertFilters,
  type AlertType,
  type TruckAlert,
} from "../../server/types";
import { useIncidentFromAlert } from "../../../claims/server/hooks";
import {
  INCIDENT_SEVERITIES,
  INCIDENT_TYPES,
  type IncidentSeverity,
  type IncidentType,
} from "../../../claims/server/types";
import {
  DataState,
  Field,
  FilterBar,
  FilterSelect,
  OrgName,
  OrgSelect,
  PageHeader,
  Pagination,
  Panel,
  Pill,
  Textarea,
  formatDateTime,
  osmLink,
  parseOptionalInt,
  severityTone,
  useOrgNameMap,
} from "../components/shared";

/** Mirrors the backend default mapping (alert type -> incident type). */
const DEFAULT_INCIDENT_TYPE: Record<AlertType, IncidentType> = {
  route_deviation: "other",
  unusual_stop: "delay",
  night_stop: "delay",
  late: "delay",
  gps_offline: "other",
};

function detailSummary(a: TruckAlert): string | null {
  const d = a.details;
  if (!d) return null;
  const parts: string[] = [];
  for (const [k, v] of Object.entries(d)) {
    if (v === null || v === undefined || typeof v === "object") continue;
    parts.push(`${k.replace(/_/g, " ")}: ${String(v)}`);
    if (parts.length >= 3) break;
  }
  return parts.length ? parts.join(" · ") : null;
}

export function AlertsView() {
  const { t } = useTranslation("operations");
  const [filters, setFilters] = useState<AlertFilters>({
    page: 1,
    per_page: 20,
    open_only: true,
  });
  const [shipInput, setShipInput] = useState("");
  const [ackTarget, setAckTarget] = useState<TruckAlert | null>(null);
  const [incidentTarget, setIncidentTarget] = useState<TruckAlert | null>(null);

  const query = useAlerts(filters);
  const transporters = useOrganizations("transporter");
  const names = useOrgNameMap(transporters.data);
  const items = query.data?.items ?? [];

  const update = (patch: Partial<AlertFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title={t("alerts_title")}
        description={t("alerts_description")}
        onRefresh={() => query.refetch()}
        refreshing={query.isFetching}
      />

      <FilterBar>
        <FilterSelect
          label={t("alert_type")}
          value={filters.type}
          options={ALERT_TYPES}
          renderLabel={(v) => t(`alert_type_${v}`)}
          onChange={(v) => update({ type: v })}
        />
        <FilterSelect
          label={t("severity")}
          value={filters.severity}
          options={SEVERITIES}
          renderLabel={(v) => t(`severity_${v}`)}
          onChange={(v) => update({ severity: v })}
        />
        <FilterSelect
          label={t("alert_state")}
          value={filters.open_only ? "open" : undefined}
          options={["open"] as const}
          renderLabel={() => t("open_only")}
          allLabel={t("open_and_resolved")}
          onChange={(v) => update({ open_only: v === "open" })}
        />
        <FilterSelect
          label={t("acknowledgement")}
          value={
            filters.acknowledged === undefined
              ? undefined
              : filters.acknowledged
                ? "yes"
                : "no"
          }
          options={["no", "yes"] as const}
          renderLabel={(v) => (v === "yes" ? t("acknowledged") : t("not_acknowledged"))}
          onChange={(v) => update({ acknowledged: v === undefined ? undefined : v === "yes" })}
        />
        <OrgSelect
          label={t("transporter")}
          value={filters.transporter_id}
          orgs={transporters.data}
          onChange={(v) => update({ transporter_id: v })}
        />
        <Field label={t("ship_id")}>
          <Input
            className="h-9 w-28 bg-background"
            inputMode="numeric"
            value={shipInput}
            onChange={(e) => setShipInput(e.target.value)}
            onBlur={() => update({ ship_id: parseOptionalInt(shipInput) })}
            onKeyDown={(e) => {
              if (e.key === "Enter") update({ ship_id: parseOptionalInt(shipInput) });
            }}
          />
        </Field>
      </FilterBar>

      <Panel>
        <DataState
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={items.length === 0}
          onRetry={() => query.refetch()}
          emptyTitle={t("no_alerts")}
          emptyDescription={t("no_alerts_help")}
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("alert")}</TableHead>
                  <TableHead>{t("transporter")}</TableHead>
                  <TableHead>{t("shipment")}</TableHead>
                  <TableHead>{t("started_at")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((a) => {
                  const summary = detailSummary(a);
                  return (
                    <TableRow key={a.id}>
                      <TableCell className="align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium">{t(`alert_type_${a.type}`)}</span>
                          <Pill tone={severityTone(a.severity)}>{t(`severity_${a.severity}`)}</Pill>
                        </div>
                        {summary && (
                          <div className="mt-1 max-w-sm text-xs text-muted-foreground">{summary}</div>
                        )}
                        {a.latitude !== null && a.longitude !== null && (
                          <a
                            href={osmLink(a.latitude, a.longitude, 14)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            {a.latitude.toFixed(4)}, {a.longitude.toFixed(4)}
                          </a>
                        )}
                      </TableCell>
                      <TableCell className="align-top text-sm">
                        <OrgName id={a.transporter_id} names={names} />
                        <div className="text-xs text-muted-foreground">
                          {a.truck_id ? t("truck_n", { id: a.truck_id }) : null}
                          {a.driver_id ? ` · ${t("driver_n", { id: a.driver_id })}` : null}
                        </div>
                      </TableCell>
                      <TableCell className="align-top text-sm">
                        {a.ship_id ? (
                          <Link
                            href={`/dashboard/cs/assign-transporter/${a.ship_id}`}
                            className="text-primary hover:underline"
                          >
                            {t("ship_n", { id: a.ship_id })}
                          </Link>
                        ) : (
                          "—"
                        )}
                        {a.ship_item_id && (
                          <div className="text-xs text-muted-foreground">
                            {t("item_n", { id: a.ship_item_id })}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap align-top text-sm">
                        {formatDateTime(a.started_at)}
                        {a.resolved_at && (
                          <div className="text-xs text-muted-foreground">
                            {t("resolved_at_value", { date: formatDateTime(a.resolved_at) })}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="flex flex-col items-start gap-1">
                          <Pill tone={a.resolved_at ? "green" : "orange"}>
                            {a.resolved_at ? t("resolved") : t("open")}
                          </Pill>
                          {a.acknowledged_at ? (
                            <span
                              className="text-xs text-muted-foreground"
                              title={a.acknowledgement_note ?? undefined}
                            >
                              {t("acknowledged_on", { date: formatDateTime(a.acknowledged_at) })}
                            </span>
                          ) : null}
                          {a.acknowledgement_note && (
                            <span className="max-w-[200px] truncate text-xs italic text-muted-foreground">
                              “{a.acknowledgement_note}”
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="align-top text-right">
                        <div className="flex flex-col items-end gap-1.5 lg:flex-row lg:justify-end">
                          {!a.acknowledged_at && (
                            <Button variant="outline" size="sm" onClick={() => setAckTarget(a)}>
                              <Check className="h-4 w-4" />
                              {t("acknowledge")}
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => setIncidentTarget(a)}>
                            <FileWarning className="h-4 w-4" />
                            {t("create_incident")}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={filters.page}
            pages={query.data?.pages ?? 1}
            total={query.data?.total ?? 0}
            onPage={(p) => update({ page: p })}
            disabled={query.isFetching}
          />
        </DataState>
      </Panel>

      <AcknowledgeDialog alert={ackTarget} onClose={() => setAckTarget(null)} />
      <IncidentFromAlertDialog alert={incidentTarget} onClose={() => setIncidentTarget(null)} />
    </div>
  );
}

function AcknowledgeDialog({ alert, onClose }: { alert: TruckAlert | null; onClose: () => void }) {
  const { t } = useTranslation("operations");
  const [note, setNote] = useState("");
  const ack = useAcknowledgeAlert();
  return (
    <Dialog
      open={!!alert}
      onOpenChange={(o) => {
        if (!o) {
          setNote("");
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("acknowledge_alert")}</DialogTitle>
          <DialogDescription>{t("acknowledge_alert_help")}</DialogDescription>
        </DialogHeader>
        <Field label={t("note_optional")}>
          <Textarea value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={ack.isPending}>
            {t("cancel")}
          </Button>
          <Button
            disabled={ack.isPending || !alert}
            onClick={() =>
              alert &&
              ack.mutate(
                { id: alert.id, note: note.trim() || undefined },
                {
                  onSuccess: () => {
                    setNote("");
                    onClose();
                  },
                },
              )
            }
          >
            {ack.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("acknowledge")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function IncidentFromAlertDialog({
  alert,
  onClose,
}: {
  alert: TruckAlert | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!alert} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {alert && <IncidentFromAlertForm key={alert.id} alert={alert} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function IncidentFromAlertForm({ alert, onClose }: { alert: TruckAlert; onClose: () => void }) {
  const { t } = useTranslation("operations");
  const { t: tc } = useTranslation("claims");
  const [type, setType] = useState<IncidentType>(DEFAULT_INCIDENT_TYPE[alert.type] ?? "other");
  const [severity, setSeverity] = useState<IncidentSeverity>(alert.severity);
  const [description, setDescription] = useState("");
  const [createdId, setCreatedId] = useState<number | null>(null);
  const create = useIncidentFromAlert();

  if (createdId) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>{t("incident_ready")}</DialogTitle>
          <DialogDescription>{t("incident_ready_help", { id: createdId })}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button asChild>
            <Link href={`/dashboard/cs/claims?incident=${createdId}`}>{t("open_incident")}</Link>
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("create_incident_from_alert")}</DialogTitle>
        <DialogDescription>{t("create_incident_from_alert_help")}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={tc("incident_type")}>
          <Select value={type} onValueChange={(v) => setType(v as IncidentType)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {INCIDENT_TYPES.map((it) => (
                <SelectItem key={it} value={it}>
                  {tc(`incident_type_${it}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("severity")}>
          <Select value={severity} onValueChange={(v) => setSeverity(v as IncidentSeverity)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {INCIDENT_SEVERITIES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`severity_${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("description_optional")} className="sm:col-span-2">
          <Textarea
            value={description}
            maxLength={2000}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={create.isPending}>
          {t("cancel")}
        </Button>
        <Button
          disabled={create.isPending}
          onClick={() =>
            create.mutate(
              {
                alertId: alert.id,
                payload: { type, severity, description: description.trim() || null },
              },
              { onSuccess: (res) => setCreatedId(res?.result?.id ?? null) },
            )
          }
        >
          {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("create_incident")}
        </Button>
      </DialogFooter>
    </>
  );
}

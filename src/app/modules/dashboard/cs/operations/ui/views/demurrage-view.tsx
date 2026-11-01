"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDemurrageDashboard, useOrganizations } from "../../server/hooks";
import type {
  ChargeClock,
  ContainerDemurrageStatus,
  DemurrageFilters,
} from "../../server/types";
import {
  DataState,
  Field,
  FilterBar,
  InfoNote,
  OrgSelect,
  PageHeader,
  Panel,
  Pill,
  formatDate,
  formatMoney,
  type Tone,
} from "../components/shared";

const STATE_TONE: Record<string, Tone> = {
  accruing: "red",
  warning: "amber",
  ok: "green",
  closed: "gray",
};

/** Fallback urgency ordering (the backend already returns most urgent first). */
const STATE_RANK: Record<string, number> = { accruing: 0, warning: 1, ok: 2, closed: 3 };

function sortByUrgency(items: ContainerDemurrageStatus[]) {
  return [...items].sort((a, b) => {
    const r = (STATE_RANK[a.state] ?? 9) - (STATE_RANK[b.state] ?? 9);
    if (r !== 0) return r;
    const fa = a.free_days_left ?? Number.POSITIVE_INFINITY;
    const fb = b.free_days_left ?? Number.POSITIVE_INFINITY;
    if (fa !== fb) return fa - fb;
    return Number(b.total_projected_charges) - Number(a.total_projected_charges);
  });
}

export function DemurrageView() {
  const { t } = useTranslation("operations");
  const [filters, setFilters] = useState<DemurrageFilters>({});
  const [projectInput, setProjectInput] = useState("");
  const query = useDemurrageDashboard(filters);
  const shippers = useOrganizations("shipper");
  const data = query.data;
  const items = data ? sortByUrgency(data.items) : [];

  const applyProjection = () => {
    const n = Number(projectInput);
    setFilters((f) => ({
      ...f,
      project_days:
        projectInput.trim() && Number.isInteger(n) && n >= 0 && n <= 365 ? n : undefined,
    }));
  };

  const currencies = Array.from(
    new Set([
      ...Object.keys(data?.totals_to_date ?? {}),
      ...Object.keys(data?.totals_projected ?? {}),
    ]),
  );

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title={t("demurrage_title")}
        description={t("demurrage_description")}
        onRefresh={() => query.refetch()}
        refreshing={query.isFetching}
      />

      <FilterBar>
        <OrgSelect
          label={t("shipper")}
          value={filters.shipper_id}
          orgs={shippers.data}
          onChange={(v) => setFilters((f) => ({ ...f, shipper_id: v }))}
        />
        <Field label={t("project_days")}>
          <Input
            className="h-9 w-28 bg-background"
            inputMode="numeric"
            placeholder="0–365"
            value={projectInput}
            onChange={(e) => setProjectInput(e.target.value)}
            onBlur={applyProjection}
            onKeyDown={(e) => e.key === "Enter" && applyProjection()}
          />
        </Field>
        <label className="flex h-9 items-center gap-2 text-sm">
          <Checkbox
            checked={!!filters.include_closed}
            onCheckedChange={(c) =>
              setFilters((f) => ({ ...f, include_closed: c === true || undefined }))
            }
          />
          {t("include_closed")}
        </label>
      </FilterBar>

      {!filters.shipper_id && (
        <InfoNote>{t("demurrage_all_shippers_note")}</InfoNote>
      )}

      {data && currencies.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {currencies.map((c) => (
            <div key={c} className="rounded-lg border bg-background p-4">
              <div className="text-xs font-medium uppercase text-muted-foreground">{c}</div>
              <div className="mt-1 text-xl font-bold">
                {formatMoney(data.totals_to_date?.[c] ?? 0, c)}
              </div>
              <div className="text-xs text-muted-foreground">{t("charges_to_date")}</div>
              <div className="mt-2 text-sm font-medium">
                {formatMoney(data.totals_projected?.[c] ?? 0, c)}
              </div>
              <div className="text-xs text-muted-foreground">
                {t("projected_by", { date: formatDate(data.projection_date) })}
              </div>
            </div>
          ))}
        </div>
      )}

      {data && data.containers_missing_free_time.length > 0 && (
        <InfoNote tone="warning">
          {t("missing_free_time", {
            count: data.containers_missing_free_time.length,
            ids: data.containers_missing_free_time.slice(0, 20).join(", "),
          })}
        </InfoNote>
      )}

      <Panel>
        <DataState
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={items.length === 0}
          onRetry={() => query.refetch()}
          emptyTitle={t("no_demurrage")}
          emptyDescription={t("no_demurrage_help")}
        >
          {data && (
            <div className="border-b px-4 py-2 text-xs text-muted-foreground">
              {t("as_of", { date: formatDate(data.as_of) })}
            </div>
          )}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("container")}</TableHead>
                  <TableHead>{t("shipment")}</TableHead>
                  <TableHead>{t("state")}</TableHead>
                  <TableHead>{t("port_clock")}</TableHead>
                  <TableHead>{t("detention_clock")}</TableHead>
                  <TableHead className="text-right">{t("charges_to_date")}</TableHead>
                  <TableHead className="text-right">{t("projected")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((c) => (
                  <TableRow key={c.container_id}>
                    <TableCell>
                      <div className="font-mono font-medium">{c.container_number}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.shipping_line ?? "—"}
                        {c.is_returning ? ` · ${t("returning")}` : ""}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {c.ship_id ? (
                        <Link
                          href={`/dashboard/cs/assign-transporter/${c.ship_id}`}
                          className="text-primary hover:underline"
                        >
                          {c.tracking_number ?? t("ship_n", { id: c.ship_id })}
                        </Link>
                      ) : (
                        c.tracking_number ?? "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <Pill tone={STATE_TONE[c.state] ?? "gray"}>
                        {t(`demurrage_state_${c.state}`, { defaultValue: c.state })}
                      </Pill>
                      {c.active_clock && c.free_days_left !== null && (
                        <div className="mt-1 text-xs text-muted-foreground">
                          {t("free_days_left_value", { count: c.free_days_left })}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <ClockCell clock={c.port} active={c.active_clock === "port"} />
                    </TableCell>
                    <TableCell>
                      {c.detention ? (
                        <ClockCell clock={c.detention} active={c.active_clock === "detention"} />
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-medium">
                      {formatMoney(c.total_charges_to_date, c.currency)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-sm">
                      {formatMoney(c.total_projected_charges, c.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DataState>
      </Panel>
    </div>
  );
}

function ClockCell({ clock, active }: { clock: ChargeClock; active: boolean }) {
  const { t } = useTranslation("operations");
  return (
    <div className="space-y-0.5 text-xs">
      <div className="flex items-center gap-1.5">
        <span className="font-medium">
          {t("days_used_of_free", { used: clock.days_used, free: clock.free_days })}
        </span>
        {active && <Pill tone="blue">{t("running")}</Pill>}
        {!clock.running && clock.stopped_at && <Pill tone="gray">{t("stopped")}</Pill>}
      </div>
      {clock.last_free_day && (
        <div className="text-muted-foreground">
          {t("last_free_day_value", { date: formatDate(clock.last_free_day) })}
        </div>
      )}
      {clock.chargeable_days > 0 && (
        <div className="text-red-600 dark:text-red-400">
          {t("chargeable_days_value", { count: clock.chargeable_days })}
        </div>
      )}
    </div>
  );
}

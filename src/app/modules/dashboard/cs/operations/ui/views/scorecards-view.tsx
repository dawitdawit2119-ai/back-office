"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Calculator, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  useDriverScorecards,
  useOrganizations,
  useRecomputeTripScore,
  useTripScores,
} from "../../server/hooks";
import type { DriverScorecardSummary, ScorecardFilters } from "../../server/types";
import {
  DataState,
  Field,
  FilterBar,
  OrgName,
  OrgSelect,
  PageHeader,
  Pagination,
  Panel,
  Pill,
  formatDateTime,
  parseOptionalInt,
  useOrgNameMap,
} from "../components/shared";

function scoreTone(score: number) {
  if (score >= 85) return "green" as const;
  if (score >= 70) return "amber" as const;
  return "red" as const;
}

function num(v: unknown): number {
  return typeof v === "number" ? v : 0;
}

export function ScorecardsView() {
  const { t } = useTranslation("operations");
  const [transporterId, setTransporterId] = useState<number | undefined>();
  const [driver, setDriver] = useState<DriverScorecardSummary | null>(null);
  const [summaryPage, setSummaryPage] = useState(1);
  const [tripPage, setTripPage] = useState(1);
  const [recomputeInput, setRecomputeInput] = useState("");

  const summaryFilters: ScorecardFilters = {
    page: summaryPage,
    per_page: 20,
    transporter_id: transporterId,
  };
  const tripFilters: ScorecardFilters = {
    page: tripPage,
    per_page: 20,
    transporter_id: transporterId,
    driver_id: driver?.driver_id,
  };

  const summaries = useDriverScorecards(summaryFilters);
  const trips = useTripScores(tripFilters);
  const recompute = useRecomputeTripScore();
  const transporters = useOrganizations("transporter");
  const names = useOrgNameMap(transporters.data);

  const summaryItems = summaries.data?.items ?? [];
  const tripItems = trips.data?.items ?? [];
  const recomputeId = parseOptionalInt(recomputeInput);

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title={t("scorecards_title")}
        description={t("scorecards_description")}
        onRefresh={() => {
          summaries.refetch();
          trips.refetch();
        }}
        refreshing={summaries.isFetching || trips.isFetching}
      />

      <FilterBar>
        <OrgSelect
          label={t("transporter")}
          value={transporterId}
          orgs={transporters.data}
          onChange={(v) => {
            setTransporterId(v);
            setDriver(null);
            setSummaryPage(1);
            setTripPage(1);
          }}
        />
        <div className="ml-auto flex items-end gap-2">
          <Field label={t("recompute_trip_score_for_item")}>
            <Input
              className="h-9 w-36 bg-background"
              inputMode="numeric"
              placeholder={t("ship_item_id")}
              value={recomputeInput}
              onChange={(e) => setRecomputeInput(e.target.value)}
            />
          </Field>
          <Button
            variant="outline"
            disabled={!recomputeId || recompute.isPending}
            onClick={() =>
              recomputeId &&
              recompute.mutate(recomputeId, { onSuccess: () => setRecomputeInput("") })
            }
          >
            {recompute.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Calculator className="h-4 w-4" />
            )}
            {t("recompute")}
          </Button>
        </div>
      </FilterBar>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t("driver_aggregates")}</h2>
        <Panel>
          <DataState
            isLoading={summaries.isLoading}
            error={summaries.error}
            isEmpty={summaryItems.length === 0}
            onRetry={() => summaries.refetch()}
            emptyTitle={t("no_scorecards")}
            emptyDescription={t("no_scorecards_help")}
          >
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("driver")}</TableHead>
                    <TableHead>{t("transporter")}</TableHead>
                    <TableHead className="text-right">{t("trips")}</TableHead>
                    <TableHead className="text-right">{t("avg_score")}</TableHead>
                    <TableHead className="text-right">{t("total_km")}</TableHead>
                    <TableHead className="text-right">{t("on_time_rate")}</TableHead>
                    <TableHead className="text-right">{t("speeding")}</TableHead>
                    <TableHead className="text-right">{t("harsh_events")}</TableHead>
                    <TableHead className="text-right">{t("long_stops")}</TableHead>
                    <TableHead>{t("last_computed")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summaryItems.map((s) => (
                    <TableRow
                      key={`${s.driver_id}-${s.transporter_id}`}
                      className={cn(
                        "cursor-pointer",
                        driver?.driver_id === s.driver_id && "bg-muted/60",
                      )}
                      onClick={() => {
                        setDriver((d) => (d?.driver_id === s.driver_id ? null : s));
                        setTripPage(1);
                      }}
                    >
                      <TableCell className="font-medium">
                        {s.driver_name ?? t("driver_n", { id: s.driver_id })}
                      </TableCell>
                      <TableCell>
                        <OrgName id={s.transporter_id} names={names} />
                      </TableCell>
                      <TableCell className="text-right">{s.trips}</TableCell>
                      <TableCell className="text-right">
                        <Pill tone={scoreTone(s.average_score)}>{s.average_score.toFixed(1)}</Pill>
                      </TableCell>
                      <TableCell className="text-right">{s.total_km.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        {s.on_time_rate === null ? "—" : `${Math.round(s.on_time_rate * 100)}%`}
                      </TableCell>
                      <TableCell className="text-right">{s.speeding_events}</TableCell>
                      <TableCell className="text-right">{s.harsh_events}</TableCell>
                      <TableCell className="text-right">{s.long_unplanned_stops}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {formatDateTime(s.last_computed_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <Pagination
              page={summaryPage}
              pages={summaries.data?.pages ?? 1}
              total={summaries.data?.total ?? 0}
              onPage={setSummaryPage}
              disabled={summaries.isFetching}
            />
          </DataState>
        </Panel>
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{t("trip_scores")}</h2>
          {driver && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setDriver(null);
                setTripPage(1);
              }}
            >
              {driver.driver_name ?? t("driver_n", { id: driver.driver_id })}
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
          {!driver && (
            <span className="text-sm text-muted-foreground">{t("trip_scores_hint")}</span>
          )}
        </div>
        <Panel>
          <DataState
            isLoading={trips.isLoading}
            error={trips.error}
            isEmpty={tripItems.length === 0}
            onRetry={() => trips.refetch()}
            emptyTitle={t("no_trip_scores")}
          >
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("trip")}</TableHead>
                    <TableHead>{t("driver")}</TableHead>
                    <TableHead className="text-right">{t("score")}</TableHead>
                    <TableHead className="text-right">{t("km")}</TableHead>
                    <TableHead>{t("on_time")}</TableHead>
                    <TableHead className="text-right">{t("speeding")}</TableHead>
                    <TableHead className="text-right">{t("harsh_braking")}</TableHead>
                    <TableHead className="text-right">{t("harsh_acceleration")}</TableHead>
                    <TableHead className="text-right">{t("long_stops")}</TableHead>
                    <TableHead className="text-right">{t("night_stops")}</TableHead>
                    <TableHead>{t("computed_at")}</TableHead>
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tripItems.map((s) => {
                    const m = s.metrics ?? {};
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="whitespace-nowrap text-sm">
                          <div className="font-medium">
                            {t("ship_n", { id: s.ship_id })} · {t("item_n", { id: s.ship_item_id })}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDateTime(s.trip_started_at)} → {formatDateTime(s.trip_ended_at)}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {t("driver_n", { id: s.driver_id })}
                          {s.truck_id ? (
                            <div className="text-xs text-muted-foreground">
                              {t("truck_n", { id: s.truck_id })}
                            </div>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-right">
                          <Pill tone={scoreTone(s.score)}>{s.score.toFixed(1)}</Pill>
                        </TableCell>
                        <TableCell className="text-right">{s.total_km.toLocaleString()}</TableCell>
                        <TableCell>
                          {s.on_time === null ? (
                            "—"
                          ) : s.on_time ? (
                            <Pill tone="green">{t("yes")}</Pill>
                          ) : (
                            <Pill tone="red">
                              {m.hours_late
                                ? t("hours_late", { hours: Number(m.hours_late).toFixed(1) })
                                : t("no")}
                            </Pill>
                          )}
                        </TableCell>
                        <TableCell className="text-right" title={m.max_speed_kmh ? t("max_speed_value", { speed: m.max_speed_kmh }) : undefined}>
                          {num(m.speeding_events)}
                        </TableCell>
                        <TableCell className="text-right">{num(m.harsh_braking_events)}</TableCell>
                        <TableCell className="text-right">{num(m.harsh_acceleration_events)}</TableCell>
                        <TableCell className="text-right">{num(m.long_unplanned_stops)}</TableCell>
                        <TableCell className="text-right">{num(m.night_stops)}</TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {formatDateTime(s.computed_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={recompute.isPending}
                            onClick={() => recompute.mutate(s.ship_item_id)}
                          >
                            <Calculator className="h-4 w-4" />
                            {t("recompute")}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <Pagination
              page={tripPage}
              pages={trips.data?.pages ?? 1}
              total={trips.data?.total ?? 0}
              onPage={setTripPage}
              disabled={trips.isFetching}
            />
          </DataState>
        </Panel>
      </section>
    </div>
  );
}

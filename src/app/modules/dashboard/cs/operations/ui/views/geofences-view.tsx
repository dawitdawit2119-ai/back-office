"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import { ExternalLink, Loader2, MapPin, Pencil, Plus, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useGeofences, useSeedGeofences } from "../../server/hooks";
import {
  GEOFENCE_TYPES,
  type Geofence,
  type GeofenceFilters,
  type GeofenceType,
} from "../../server/types";
import { GeofenceFormDialog } from "../components/geofence-form-dialog";
import {
  DataState,
  FilterBar,
  FilterSelect,
  InfoNote,
  PageHeader,
  Pagination,
  Panel,
  Pill,
  osmLink,
} from "../components/shared";

const GeofenceMap = dynamic(() => import("../components/geofence-map"), {
  ssr: false,
  loading: () => <div className="h-[380px] w-full animate-pulse rounded-lg bg-muted" />,
});

export function GeofencesView() {
  const { t } = useTranslation("operations");
  const [filters, setFilters] = useState<GeofenceFilters>({ page: 1, per_page: 50 });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Geofence | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [seedOpen, setSeedOpen] = useState(false);
  const [showMap, setShowMap] = useState(true);

  const query = useGeofences(filters);
  const seed = useSeedGeofences();
  const items = query.data?.items ?? [];
  const approximateCount = items.filter((g) => g.is_approximate).length;

  const update = (patch: Partial<GeofenceFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  const typeLabel = (gt: GeofenceType) => t(`geofence_type_${gt}`);

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title={t("geofences_title")}
        description={t("geofences_description")}
        onRefresh={() => query.refetch()}
        refreshing={query.isFetching}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setSeedOpen(true)}>
              <Sprout className="h-4 w-4" />
              {t("seed_defaults")}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              {t("create_geofence")}
            </Button>
          </>
        }
      />

      {approximateCount > 0 && (
        <InfoNote tone="warning">
          {t("approximate_banner", { count: approximateCount })}
        </InfoNote>
      )}

      <FilterBar>
        <FilterSelect
          label={t("type")}
          value={filters.type}
          options={GEOFENCE_TYPES}
          renderLabel={typeLabel}
          onChange={(v) => update({ type: v })}
        />
        <FilterSelect
          label={t("status")}
          value={
            filters.active === undefined ? undefined : filters.active ? "active" : "inactive"
          }
          options={["active", "inactive"] as const}
          renderLabel={(v) => t(v)}
          onChange={(v) => update({ active: v === undefined ? undefined : v === "active" })}
        />
        <div className="ml-auto">
          <Button variant="ghost" size="sm" onClick={() => setShowMap((s) => !s)}>
            <MapPin className="h-4 w-4" />
            {showMap ? t("hide_map") : t("show_map")}
          </Button>
        </div>
      </FilterBar>

      {showMap && items.length > 0 && (
        <GeofenceMap
          geofences={items}
          selectedId={selectedId}
          typeLabel={typeLabel}
          approximateLabel={t("approximate")}
        />
      )}

      <Panel>
        <DataState
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={items.length === 0}
          onRetry={() => query.refetch()}
          emptyTitle={t("no_geofences")}
          emptyDescription={t("no_geofences_help")}
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("name")}</TableHead>
                  <TableHead>{t("type")}</TableHead>
                  <TableHead>{t("coordinates")}</TableHead>
                  <TableHead>{t("shape")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((g) => (
                  <TableRow
                    key={g.id}
                    className={cn("cursor-pointer", selectedId === g.id && "bg-muted/60")}
                    onClick={() => setSelectedId((s) => (s === g.id ? null : g.id))}
                  >
                    <TableCell>
                      <div className="font-medium">{g.name}</div>
                      {g.code && (
                        <div className="font-mono text-xs text-muted-foreground">{g.code}</div>
                      )}
                      {g.notes && (
                        <div className="max-w-xs truncate text-xs text-muted-foreground" title={g.notes}>
                          {g.notes}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Pill tone="blue">{typeLabel(g.type)}</Pill>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs">
                      {g.latitude.toFixed(4)}, {g.longitude.toFixed(4)}
                      <a
                        href={osmLink(g.latitude, g.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 inline-flex items-center text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                        title={t("open_in_osm")}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {g.polygon && g.polygon.length >= 3
                        ? t("polygon_n_points", { count: g.polygon.length })
                        : t("circle_radius", { radius: (g.radius_m ?? 0).toLocaleString() })}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <Pill tone={g.active ? "green" : "gray"}>
                          {g.active ? t("active") : t("inactive")}
                        </Pill>
                        {g.is_approximate && <Pill tone="amber">{t("approximate")}</Pill>}
                        {g.organization_id && (
                          <Pill tone="violet">{t("customer_org", { id: g.organization_id })}</Pill>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditing(g);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                        {t("edit")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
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

      <GeofenceFormDialog open={formOpen} onOpenChange={setFormOpen} geofence={editing} />

      <Dialog open={seedOpen} onOpenChange={setSeedOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("seed_defaults")}</DialogTitle>
            <DialogDescription>{t("seed_defaults_description")}</DialogDescription>
          </DialogHeader>
          <InfoNote tone="warning">{t("seed_defaults_warning")}</InfoNote>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSeedOpen(false)} disabled={seed.isPending}>
              {t("cancel")}
            </Button>
            <Button
              onClick={() => seed.mutate(undefined, { onSuccess: () => setSeedOpen(false) })}
              disabled={seed.isPending}
            >
              {seed.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("seed_defaults_confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

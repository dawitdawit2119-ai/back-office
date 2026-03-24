"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Truck,
  User,
  Building2,
  Package,
  Calendar,
  Phone,
  Mail,
  FileText,
  AlertCircle,
  MapPin,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useShipItemDetailForTracking } from "../../server/hooks/use-ship-item-tracking-detail";
import { useTrackForCs } from "../../server/hooks/use-track-for-cs";

interface ShipItemTrackingSheetProps {
  shipItemId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatDate(iso: string | undefined | null): string {
  if (iso == null || iso === "") return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
      dateStyle: "long",
      timeStyle: "short",
    });
  } catch {
    try {
      const d = new Date(iso);
      return `${d.toLocaleDateString(undefined, { dateStyle: "long" })} at ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
    } catch {
      return iso;
    }
  }
}

function statusVariant(status: string) {
  const s = (status || "").toLowerCase();
  if (s === "delivered") return "default";
  if (s === "in_transit" || s === "in transit") return "secondary";
  if (s === "pending" || s === "assigned") return "outline";
  return "outline";
}

function statusLabel(status: string) {
  return (status || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** OpenStreetMap embed URL centered on lat/lng with a marker */
function buildMapEmbedUrl(lat: number, lon: number, delta = 0.015): string {
  const minLon = lon - delta;
  const minLat = lat - delta;
  const maxLon = lon + delta;
  const maxLat = lat + delta;
  const bbox = `${minLon},${minLat},${maxLon},${maxLat}`;
  const marker = `${lat},${lon}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(marker)}`;
}

export function ShipItemTrackingSheet({
  shipItemId,
  open,
  onOpenChange,
}: ShipItemTrackingSheetProps) {
  const { t } = useTranslation();
  const { data, isLoading, isError, error } = useShipItemDetailForTracking(
    open ? (shipItemId ?? undefined) : undefined,
  );
  const {
    data: locationData,
    isLoading: isLocationLoading,
    isRefetching: isLocationRefetching,
  } = useTrackForCs(open ? (shipItemId ?? undefined) : undefined);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md overflow-y-auto flex flex-col"
      >
        <SheetHeader className="border-b pb-4">
          <SheetTitle className="flex items-center gap-2">
            {t('track_ship_item')}
            {data && (
              <span className="text-muted-foreground font-normal">
                #{data.id}
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto py-4 pl-4 space-y-6 pr-2">
          {isLoading && (
            <div className="space-y-4">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          )}

          {isError && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <AlertCircle className="h-10 w-10 text-destructive mb-2" />
              <p className="text-sm font-medium text-destructive">
                {t('failed_load_tracking')}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {error instanceof Error ? error.message : "Unknown error"}
              </p>
            </div>
          )}

          {data && !isLoading && (
            <>
              {/* Status */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm text-muted-foreground">{t('status')}</span>
                <Badge
                  variant={statusVariant(data.status)}
                  className="capitalize"
                >
                  {statusLabel(data.status)}
                </Badge>
              </div>

              {/* Latest truck location */}
              <Card className="border-zinc-200 dark:border-zinc-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-zinc-500" />
                    {t('latest_location')}
                    {isLocationRefetching && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {isLocationLoading && !locationData && (
                    <Skeleton className="h-16 w-full" />
                  )}
                  {!isLocationLoading && !locationData && (
                    <p className="text-muted-foreground text-xs">
                      {t('no_location_data')}
                    </p>
                  )}
                  {locationData && (
                    <>
                      <div
                        className="rounded-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden bg-zinc-100 dark:bg-zinc-900"
                        style={{ height: 200 }}
                      >
                        <iframe
                          title="Truck location map"
                          src={buildMapEmbedUrl(
                            locationData.latitude,
                            locationData.longitude,
                          )}
                          className="w-full h-full border-0"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {locationData.gps_time && (
                          <span className="text-xs text-muted-foreground">
                            {formatDate(locationData.gps_time)}
                          </span>
                        )}
                        <a
                          href={`https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-brand-primary hover:underline text-xs font-medium"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {t('open_in_google_maps')}
                        </a>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Driver */}
              {data.driver && (
                <Card className="border-zinc-200 dark:border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <User className="h-4 w-4 text-zinc-500" />
                      {t('driver')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-sm">
                    <p className="font-medium">
                      {data.driver.first_name} {data.driver.last_name}
                    </p>
                    {data.driver.phone_number && (
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <a
                          href={`tel:${data.driver.phone_number}`}
                          className="hover:underline"
                        >
                          {data.driver.phone_number}
                        </a>
                      </p>
                    )}
                    {data.driver.email && (
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <a
                          href={`mailto:${data.driver.email}`}
                          className="hover:underline truncate"
                        >
                          {data.driver.email}
                        </a>
                      </p>
                    )}
                    {data.driver.driver_license_number && (
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <FileText className="h-3.5 w-3.5 shrink-0" />
                        {t('driver_license')}: {data.driver.driver_license_number}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Truck */}
              {data.truck && (
                <Card className="border-zinc-200 dark:border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Truck className="h-4 w-4 text-zinc-500" />
                      {t('truck')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-sm">
                    <p className="font-medium font-mono">
                      {data.truck.plate_number}
                    </p>
                    {data.truck.vin && (
                      <p className="text-muted-foreground">
                        {t('vin')}: {data.truck.vin}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge variant="outline" className="text-xs">
                        {data.truck.truck_type?.replace(/_/g, " ") ?? "—"}
                      </Badge>
                      {data.truck.capacity_quintal != null && (
                        <Badge variant="outline" className="text-xs">
                          {data.truck.capacity_quintal} {t('quintal')}
                        </Badge>
                      )}
                      {data.truck.status && (
                        <Badge variant="secondary" className="text-xs">
                          {data.truck.status}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Transporter */}
              {data.transporter && (
                <Card className="border-zinc-200 dark:border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-zinc-500" />
                      {t('transporter')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-sm">
                    <p className="font-medium">{data.transporter.name}</p>
                    {data.transporter.phone && (
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <a
                          href={`tel:${data.transporter.phone}`}
                          className="hover:underline"
                        >
                          {data.transporter.phone}
                        </a>
                      </p>
                    )}
                    {data.transporter.email && (
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <a
                          href={`mailto:${data.transporter.email}`}
                          className="hover:underline truncate"
                        >
                          {data.transporter.email}
                        </a>
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Containers */}
              {data.containers && data.containers.length > 0 && (
                <Card className="border-zinc-200 dark:border-zinc-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Package className="h-4 w-4 text-zinc-500" />
                      {t('containers')} ({data.containers.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {data.containers.map((c) => (
                        <li
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-sm"
                        >
                          <span className="font-mono font-medium">
                            {c.container_number}
                          </span>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {c.container_size?.replace(/_/g, " ")}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {c.container_type}
                            </Badge>
                            <span className="text-muted-foreground text-xs">
                              {c.gross_weight} {c.gross_weight_unit}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Price & timeline */}
              <Card className="border-zinc-200 dark:border-zinc-800">
                <CardContent className="pt-4 space-y-3">
                  {data.computed_price != null && (
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm text-muted-foreground">
                        {t('price')}
                      </span>
                      <span className="font-semibold">
                        {Number(data.computed_price).toLocaleString()}{" "}
                        {data.currency || "ETB"}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>{t('created_at')} {formatDate(data.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>{t('updated_at')} {formatDate(data.updated_at)}</span>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

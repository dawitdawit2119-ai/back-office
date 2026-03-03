"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Truck,
    Package,
    MapPin,
    ExternalLink,
    Calendar,
    ArrowRight,
    Navigation,
    RotateCcw,
} from "lucide-react";
import type {
    ShipTrackingTruck,
    ShipTrackingContainer,
    ShipTrackingLocationLog,
} from "../../server/types";
import dynamic from "next/dynamic";

const TrackingMap = dynamic(() => import("./tracking-map"), { ssr: false });

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function statusVariant(status: string) {
    const s = (status || "").toLowerCase();
    if (s === "delivered") return "default" as const;
    if (s === "in_transit" || s === "in transit") return "secondary" as const;
    if (s === "pending" || s === "assigned") return "outline" as const;
    return "outline" as const;
}

function statusLabel(status: string) {
    return (status || "")
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string | undefined | null): string {
    if (iso == null || iso === "") return "—";
    try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return iso;
        return d.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    } catch {
        return iso;
    }
}

function formatDateTime(iso: string): string {
    try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return iso;
        return `${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })} ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
    } catch {
        return iso;
    }
}

// buildMapEmbedUrl removed — replaced by the TrackingMap component

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function ContainerRow({ c }: { c: ShipTrackingContainer }) {
    return (
        <li className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-sm">
            <span className="font-mono font-medium">{c.container_number}</span>
            <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="text-xs">
                    {c.container_size?.replace(/_/g, " ")}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                    {c.container_type}
                </Badge>
                {c.is_returning && (
                    <Badge
                        variant="outline"
                        className="text-xs border-amber-300 text-amber-700 dark:text-amber-400 gap-1"
                    >
                        <RotateCcw className="h-3 w-3" />
                        Returning
                    </Badge>
                )}
            </div>
            {c.is_returning && c.return_location_info && (
                <p className="w-full text-xs text-muted-foreground mt-1">
                    Return to:{" "}
                    {[
                        c.return_location_info.port,
                        c.return_location_info.city,
                        c.return_location_info.country,
                    ]
                        .filter(Boolean)
                        .join(", ")}
                </p>
            )}
        </li>
    );
}

function LocationTimeline({ logs, truckId }: { logs: ShipTrackingLocationLog[]; truckId: number }) {
    if (logs.length === 0) {
        return (
            <p className="text-xs text-muted-foreground py-2">
                No location data available yet.
            </p>
        );
    }

    const latest = logs[logs.length - 1];

    // Wrap logs into a single-truck structure for TrackingMap
    const singleTruck: ShipTrackingTruck = {
        truck_id: truckId,
        ship_item: { transporter_name: null, containers: [], origin: null, destination: null, pickup_date: null, delivery_date: null, status: "" },
        location_log: logs,
        count_location_log: logs.length,
    };

    return (
        <div className="space-y-3">
            {/* Interactive map with route */}
            <TrackingMap trucks={[singleTruck]} height={220} compact />

            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                    Last seen: {formatDateTime(latest.server_arrived_time || latest.gps_time)}
                </span>
                <a
                    href={`https://www.google.com/maps?q=${latest.latitude},${latest.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-brand-primary hover:underline text-xs font-medium"
                >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open in Google Maps
                </a>
            </div>

            {/* Timeline */}
            {logs.length > 1 && (
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {[...logs].reverse().map((log, i) => (
                        <div
                            key={`${log.server_arrived_time}-${i}`}
                            className="flex items-center gap-2 text-xs text-muted-foreground"
                        >
                            <Navigation className="h-3 w-3 shrink-0 text-brand-primary/60" />
                            <span>
                                {log.latitude.toFixed(4)}, {log.longitude.toFixed(4)}
                            </span>
                            <span className="ml-auto whitespace-nowrap">
                                {formatDateTime(log.server_arrived_time || log.gps_time)}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Main Card                                                          */
/* ------------------------------------------------------------------ */

interface TrackingTruckCardProps {
    truck: ShipTrackingTruck;
    index: number;
}

export function TrackingTruckCard({ truck, index }: TrackingTruckCardProps) {
    const { ship_item } = truck;

    return (
        <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
            {/* Header strip */}
            <div className="bg-gradient-to-r from-brand-primary/5 to-transparent dark:from-brand-primary/10 px-6 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-brand-primary/10 dark:bg-brand-primary/20">
                        <Truck className="h-4 w-4 text-brand-primary" />
                    </div>
                    <div>
                        <span className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                            Truck #{truck.truck_id}
                        </span>
                        <span className="text-xs text-muted-foreground ml-2">
                            Assignment {index + 1}
                        </span>
                    </div>
                </div>
                <Badge
                    variant={statusVariant(ship_item.status)}
                    className="capitalize"
                >
                    {statusLabel(ship_item.status)}
                </Badge>
            </div>

            <CardContent className="p-6 space-y-5">
                {/* Transporter & Route */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {ship_item.transporter_name && (
                        <div>
                            <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                                Transporter
                            </span>
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-0.5">
                                {ship_item.transporter_name}
                            </p>
                        </div>
                    )}

                    {(ship_item.origin || ship_item.destination) && (
                        <div>
                            <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                                Route
                            </span>
                            <div className="flex items-center gap-2 mt-0.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                <MapPin className="h-3.5 w-3.5 text-brand-primary shrink-0" />
                                <span>{ship_item.origin || "—"}</span>
                                <ArrowRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                                <span>{ship_item.destination || "—"}</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Dates */}
                {(ship_item.pickup_date || ship_item.delivery_date) && (
                    <div className="flex flex-wrap gap-4">
                        {ship_item.pickup_date && (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5 shrink-0" />
                                Pickup: {formatDate(ship_item.pickup_date)}
                            </div>
                        )}
                        {ship_item.delivery_date && (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5 shrink-0" />
                                Delivery: {formatDate(ship_item.delivery_date)}
                            </div>
                        )}
                    </div>
                )}

                {/* Containers */}
                {ship_item.containers.length > 0 && (
                    <Card className="border-zinc-200 dark:border-zinc-800 mb-4">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <Package className="h-4 w-4 text-zinc-500" />
                                Containers ({ship_item.containers.length})
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-2">
                                {ship_item.containers.map((c, i) => (
                                    <ContainerRow key={`${c.container_number}-${i}`} c={c} />
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                )}

                {/* Location */}
                <Card className="border-zinc-200 dark:border-zinc-800 mt-2">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-zinc-500" />
                            Location
                            {truck.count_location_log > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="text-[10px] h-5 font-bold"
                                >
                                    {truck.count_location_log}{" "}
                                    {truck.count_location_log === 1 ? "point" : "points"}
                                </Badge>
                            )}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <LocationTimeline logs={truck.location_log} truckId={truck.truck_id} />
                    </CardContent>
                </Card>
            </CardContent>
        </Card>
    );
}

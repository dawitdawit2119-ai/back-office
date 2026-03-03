"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import {
    MapContainer,
    TileLayer,
    Polyline,
    CircleMarker,
    Marker,
    Popup,
    useMap,
} from "react-leaflet";
import L from "leaflet";
import type { ShipTrackingTruck, ShipTrackingLocationLog } from "../../server/types";
import { Maximize2, Minimize2 } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Colours – one per truck, cycling                                   */
/* ------------------------------------------------------------------ */
const TRUCK_COLORS = [
    "#2563eb", // blue
    "#dc2626", // red
    "#16a34a", // green
    "#d97706", // amber
    "#7c3aed", // violet
    "#0891b2", // cyan
    "#e11d48", // rose
    "#4f46e5", // indigo
];

/* ------------------------------------------------------------------ */
/*  Custom truck icon for the latest position                          */
/* ------------------------------------------------------------------ */
function createTruckIcon(color: string) {
    return L.divIcon({
        className: "",
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
        html: `<div style="
      width:28px;height:28px;border-radius:50%;
      background:${color};border:3px solid white;
      box-shadow:0 2px 8px rgba(0,0,0,.35);
      display:flex;align-items:center;justify-content:center;
    ">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
        fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
        <path d="M15 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.684-.948V8.5A1.5 1.5 0 0 1 17.209 7H19a2 2 0 0 1 2 2v9a1 1 0 0 1-1 1h-1"/>
        <circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>
      </svg>
    </div>`,
    });
}

function createStartIcon() {
    return L.divIcon({
        className: "",
        iconSize: [80, 60],
        iconAnchor: [40, 52], // Horizontal center, Vertical anchor on the dot
        popupAnchor: [0, -50],
        html: `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 60px;">
        <div style="
          background: white; color: #16a34a; border: 2px solid #16a34a; 
          border-radius: 6px; padding: 2px 10px; font-weight: 800; font-size: 13px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15); margin-bottom: 2px;
          white-space: nowrap; line-height: 1.4;
          text-transform: uppercase;
        ">
          START
        </div>
        <div style="
          width: 14px; height: 14px; border-radius: 50%;
          background: #16a34a; border: 3px solid white;
          box-shadow: 0 0 0 1px #16a34a, 0 3px 8px rgba(0,0,0,0.3);
        "></div>
      </div>
    `,
    });
}

/* ------------------------------------------------------------------ */
/*  Helper: format speed (API gives m/h → km/h)                        */
/* ------------------------------------------------------------------ */
function formatSpeed(speed: number) {
    return `${(speed / 1000).toFixed(0)} km/h`;
}

function fmtTime(iso: string): string {
    try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime()) || d.getFullYear() === 1970) return "—";
        return d.toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
        });
    } catch {
        return iso;
    }
}

function fmtDuration(ms: number): string {
    if (ms <= 0) return "—";
    const secs = Math.floor(ms / 1000);
    const hours = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    if (hours > 24) {
        const days = Math.floor(hours / 24);
        const remHrs = hours % 24;
        return `${days}d ${remHrs}h`;
    }
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
}

/* ------------------------------------------------------------------ */
/*  FitBounds helper component                                         */
/* ------------------------------------------------------------------ */
function FitBounds({ bounds, isFullscreen }: { bounds: L.LatLngBoundsExpression | null; isFullscreen: boolean }) {
    const map = useMap();
    useEffect(() => {
        if (bounds) {
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
        }
    }, [map, bounds]);

    // Force map to recalculate its container size when fullscreen toggles
    useEffect(() => {
        setTimeout(() => {
            map.invalidateSize();
        }, 100);
    }, [map, isFullscreen]);

    return null;
}

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */
interface TrackingMapProps {
    /** All trucks to display (multi-truck overview) */
    trucks: ShipTrackingTruck[];
    /** Map height when NOT fullscreen */
    height?: number;
    /** Single-truck mode: set to true to show only one truck, pass trucks=[singleTruck] */
    compact?: boolean;
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */
export default function TrackingMap({
    trucks,
    height = 340,
    compact = false,
}: TrackingMapProps) {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    /* Inject Leaflet CSS at runtime (avoids Turbopack chunk-loading issues) */
    useEffect(() => {
        const id = "leaflet-css";
        if (!document.getElementById(id)) {
            const link = document.createElement("link");
            link.id = id;
            link.rel = "stylesheet";
            link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
            link.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
            link.crossOrigin = "";
            document.head.appendChild(link);
        }
    }, []);

    /* Compute bounds across all trucks */
    const bounds = useMemo(() => {
        const allPoints: [number, number][] = [];
        for (const t of trucks) {
            for (const log of t.location_log) {
                allPoints.push([log.latitude, log.longitude]);
            }
        }
        if (allPoints.length === 0) return null;
        if (allPoints.length === 1)
            return L.latLngBounds(
                [allPoints[0][0] - 0.01, allPoints[0][1] - 0.01],
                [allPoints[0][0] + 0.01, allPoints[0][1] + 0.01],
            );
        return L.latLngBounds(allPoints.map((p) => L.latLng(p[0], p[1])));
    }, [trucks]);

    /* Filter out stationary duplicates for cleaner polylines */
    const trucksWithRoute = useMemo(() => {
        return trucks.map((t, idx) => {
            // Deduplicate consecutive identical positions
            const filtered: ShipTrackingLocationLog[] = [];
            for (const log of t.location_log) {
                const prev = filtered[filtered.length - 1];
                if (
                    prev &&
                    prev.latitude === log.latitude &&
                    prev.longitude === log.longitude
                )
                    continue;
                filtered.push(log);
            }
            const color = TRUCK_COLORS[idx % TRUCK_COLORS.length];
            return { ...t, filteredLogs: filtered, color };
        });
    }, [trucks]);

    if (!bounds) {
        return (
            <div
                className="flex items-center justify-center rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 text-sm text-muted-foreground"
                style={{ height }}
            >
                No location data to display on map
            </div>
        );
    }

    const containerStyle: React.CSSProperties = isFullscreen
        ? {
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
            background: "#000",
        }
        : {
            position: "relative",
            height,
            borderRadius: "0.75rem",
            overflow: "hidden",
            border: "1px solid var(--border, #e4e4e7)",
        };

    return (
        <div ref={containerRef} style={containerStyle}>
            {/* Fullscreen toggle */}
            <button
                onClick={() => setIsFullscreen((p) => !p)}
                className="absolute top-3 right-3 z-[10000] bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-600 rounded-lg p-2 shadow-lg hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
                title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                type="button"
            >
                {isFullscreen ? (
                    <Minimize2 className="h-4 w-4 text-zinc-700 dark:text-zinc-200" />
                ) : (
                    <Maximize2 className="h-4 w-4 text-zinc-700 dark:text-zinc-200" />
                )}
            </button>

            {/* Legend for multi-truck */}
            {!compact && trucksWithRoute.length > 1 && (
                <div className="absolute bottom-3 left-3 z-[10000] bg-white/90 dark:bg-zinc-900/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg border border-zinc-200 dark:border-zinc-700">
                    <p className="text-[10px] uppercase font-bold text-zinc-400 mb-1.5 tracking-wider">
                        Trucks
                    </p>
                    <div className="flex flex-col gap-1">
                        {trucksWithRoute.map((t) => (
                            <div key={t.truck_id} className="flex items-center gap-2">
                                <span
                                    className="inline-block w-3 h-3 rounded-full border-2 border-white shadow-sm"
                                    style={{ background: t.color }}
                                />
                                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                    Truck #{t.truck_id}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <MapContainer
                center={[9, 42]}
                zoom={6}
                scrollWheelZoom={true}
                style={{ width: "100%", height: "100%" }}
                zoomControl={!compact}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <FitBounds bounds={bounds} isFullscreen={isFullscreen} />

                {trucksWithRoute.map((t) => {
                    const logs = t.filteredLogs;
                    if (logs.length === 0) return null;

                    const positions: [number, number][] = logs.map((l) => [
                        l.latitude,
                        l.longitude,
                    ]);
                    const latest = logs[logs.length - 1];
                    const first = logs[0];

                    return (
                        <div key={t.truck_id}>
                            {/* Route polyline */}
                            <Polyline
                                positions={positions}
                                pathOptions={{
                                    color: t.color,
                                    weight: 4,
                                    opacity: 0.8,
                                    dashArray: undefined,
                                }}
                            />

                            {/* Route direction dots */}
                            {logs.length > 2 &&
                                logs
                                    .filter((_, i) => i > 0 && i < logs.length - 1 && i % Math.max(1, Math.floor(logs.length / 8)) === 0)
                                    .map((log, i) => (
                                        <CircleMarker
                                            key={`dot-${t.truck_id}-${i}`}
                                            center={[log.latitude, log.longitude]}
                                            radius={3}
                                            pathOptions={{
                                                color: t.color,
                                                fillColor: "white",
                                                fillOpacity: 1,
                                                weight: 2,
                                            }}
                                        >
                                            <Popup>
                                                <div className="text-xs space-y-0.5 min-w-[140px]">
                                                    <p className="font-bold">Truck #{t.truck_id}</p>
                                                    <p>📍 {log.latitude.toFixed(5)}, {log.longitude.toFixed(5)}</p>
                                                    <p>🚀 {formatSpeed(log.speed)}</p>
                                                    <p>{log.parking ? `🅿️ Parked (${fmtDuration(log.park_duration)})` : "🚛 Moving"}</p>
                                                    <p>🕒 {fmtTime(log.server_arrived_time)}</p>
                                                </div>
                                            </Popup>
                                        </CircleMarker>
                                    ))}

                            {/* Start marker */}
                            <Marker
                                position={[first.latitude, first.longitude]}
                                icon={createStartIcon()}
                            >
                                <Popup>
                                    <div className="text-xs space-y-0.5 min-w-[140px]">
                                        <p className="font-bold text-green-700">
                                            🟢 Start — Truck #{t.truck_id}
                                        </p>
                                        <p>📍 {first.latitude.toFixed(5)}, {first.longitude.toFixed(5)}</p>
                                        <p>🕒 {fmtTime(first.server_arrived_time || first.gps_time)}</p>
                                    </div>
                                </Popup>
                            </Marker>

                            {/* Latest position marker (truck icon) */}
                            <Marker
                                position={[latest.latitude, latest.longitude]}
                                icon={createTruckIcon(t.color)}
                            >
                                <Popup>
                                    <div className="text-xs space-y-0.5 min-w-[160px]">
                                        <p className="font-bold">
                                            🚛 Current — Truck #{t.truck_id}
                                        </p>
                                        <p>📍 {latest.latitude.toFixed(5)}, {latest.longitude.toFixed(5)}</p>
                                        <p>🚀 {formatSpeed(latest.speed)}</p>
                                        <p>{latest.parking ? `🅿️ Parked (${fmtDuration(latest.park_duration)})` : "🟢 Moving"}</p>
                                        <p>📏 {(latest.total_distance / 1000).toFixed(1)} km total</p>
                                        <p>🕒 {fmtTime(latest.server_arrived_time)}</p>
                                    </div>
                                </Popup>
                            </Marker>
                        </div>
                    );
                })}
            </MapContainer>
        </div>
    );
}

"use client";

import { useEffect, useMemo } from "react";
import {
  Circle,
  MapContainer,
  Polygon,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { LatLngBoundsExpression, LatLngTuple } from "leaflet";
import type { Geofence, GeofenceType } from "../../server/types";

const TYPE_COLORS: Record<GeofenceType, string> = {
  port: "#2563eb",
  border: "#dc2626",
  dry_port: "#16a34a",
  warehouse: "#7c3aed",
  checkpoint: "#d97706",
  custom: "#0891b2",
};

export type GeofenceMapProps = {
  geofences: Geofence[];
  selectedId?: number | null;
  height?: number;
  typeLabel: (t: GeofenceType) => string;
  approximateLabel: string;
};

function FitBounds({ bounds }: { bounds: LatLngBoundsExpression | null }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) map.fitBounds(bounds, { padding: [24, 24] });
  }, [bounds, map]);
  return null;
}

export default function GeofenceMap({
  geofences,
  selectedId,
  height = 380,
  typeLabel,
  approximateLabel,
}: GeofenceMapProps) {
  /* Inject Leaflet CSS at runtime (same approach as the tracking map) */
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

  const bounds = useMemo<LatLngBoundsExpression | null>(() => {
    const focus = selectedId
      ? geofences.filter((g) => g.id === selectedId)
      : geofences;
    const pts: LatLngTuple[] = [];
    for (const g of focus) {
      if (g.polygon && g.polygon.length) {
        for (const p of g.polygon) pts.push([p.latitude, p.longitude]);
      } else {
        pts.push([g.latitude, g.longitude]);
      }
    }
    if (!pts.length) return null;
    if (pts.length === 1) {
      const [lat, lng] = pts[0];
      const d = 0.08;
      return [
        [lat - d, lng - d],
        [lat + d, lng + d],
      ];
    }
    return pts;
  }, [geofences, selectedId]);

  return (
    <div style={{ height }} className="w-full overflow-hidden rounded-lg border">
      <MapContainer
        center={[10.2, 41]}
        zoom={6}
        scrollWheelZoom
        style={{ width: "100%", height: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds bounds={bounds} />
        {geofences.map((g) => {
          const color = TYPE_COLORS[g.type] ?? "#475569";
          const selected = g.id === selectedId;
          const pathOptions = {
            color,
            weight: selected ? 4 : 2,
            opacity: g.active ? 0.9 : 0.4,
            fillOpacity: g.active ? (selected ? 0.3 : 0.15) : 0.05,
            dashArray: g.is_approximate ? "6 6" : undefined,
          };
          const popup = (
            <Popup>
              <div className="text-sm">
                <div className="font-semibold">{g.name}</div>
                <div>
                  {typeLabel(g.type)}
                  {g.code ? ` · ${g.code}` : ""}
                </div>
                {g.radius_m ? <div>{g.radius_m.toLocaleString()} m</div> : null}
                {g.is_approximate && (
                  <div className="text-amber-700">{approximateLabel}</div>
                )}
              </div>
            </Popup>
          );
          if (g.polygon && g.polygon.length >= 3) {
            return (
              <Polygon
                key={g.id}
                positions={g.polygon.map((p) => [p.latitude, p.longitude] as LatLngTuple)}
                pathOptions={pathOptions}
              >
                {popup}
              </Polygon>
            );
          }
          return (
            <Circle
              key={g.id}
              center={[g.latitude, g.longitude]}
              radius={g.radius_m ?? 500}
              pathOptions={pathOptions}
            >
              {popup}
            </Circle>
          );
        })}
      </MapContainer>
    </div>
  );
}

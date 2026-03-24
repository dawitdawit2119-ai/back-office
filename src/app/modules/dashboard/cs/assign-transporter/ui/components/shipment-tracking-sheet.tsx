"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    MapPin,
    Truck,
    Ship,
    Calendar,
    Package,
    AlertCircle,
    Circle,
    CheckCircle2,
} from "lucide-react";
import { useTrackShip } from "../../server/hooks/use-track-ship";
import { useShipDetail } from "../../server/hooks/use-ship-detail";
import { TrackingTruckCard } from "./tracking-truck-card";
import { cn } from "@/lib/utils";
import { useMemo } from "react";
import dynamic from "next/dynamic";

const TrackingMap = dynamic(() => import("./tracking-map"), { ssr: false });

interface ShipmentTrackingSheetProps {
    shipmentId: string | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const TIMELINE_STEPS = [
    { key: "created", labelKey: "timeline_created" },
    { key: "price_requested", labelKey: "timeline_price_requested" },
    { key: "priced", labelKey: "timeline_priced" },
    { key: "accepted_by_shipper", labelKey: "timeline_accepted" },
    { key: "allocated", labelKey: "timeline_allocated" },
    { key: "ready_for_pickup", labelKey: "timeline_ready_for_pickup" },
    { key: "in_transit", labelKey: "timeline_in_transit" },
    { key: "delivered", labelKey: "timeline_delivered" },
    { key: "completed", labelKey: "timeline_completed" },
];

function StatusTimeline({ currentStatus }: { currentStatus: string }) {
    const { t } = useTranslation();
    const currentIdx = TIMELINE_STEPS.findIndex(
        (s) => s.key === currentStatus.toLowerCase(),
    );

    return (
        <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
            <CardContent className="p-6">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2 mb-5">
                    <Circle className="h-4 w-4 text-brand-primary" />
                    {t('status_timeline')}
                </h3>
                <div className="flex items-center justify-between overflow-x-auto pb-2">
                    {TIMELINE_STEPS.map((step, i) => {
                        const isDone = i <= currentIdx;
                        const isCurrent = i === currentIdx;
                        return (
                            <div key={step.key} className="flex flex-col items-center gap-1.5 min-w-[80px] relative">
                                {i > 0 && (
                                    <div
                                        className={cn(
                                            "absolute top-3 right-1/2 w-full h-0.5 -z-10",
                                            i <= currentIdx
                                                ? "bg-green-500"
                                                : "bg-zinc-200 dark:bg-zinc-700",
                                        )}
                                    />
                                )}
                                <div
                                    className={cn(
                                        "w-6 h-6 rounded-full flex items-center justify-center border-2 shrink-0 z-10",
                                        isCurrent
                                            ? "bg-green-500 border-green-500 text-white scale-110"
                                            : isDone
                                                ? "bg-green-500 border-green-500 text-white"
                                                : "bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-600 text-zinc-400",
                                    )}
                                >
                                    {isDone ? (
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                    ) : (
                                        <Circle className="h-3 w-3" />
                                    )}
                                </div>
                                <span
                                    className={cn(
                                        "text-[10px] text-center font-medium leading-tight",
                                        isCurrent
                                            ? "text-green-600 dark:text-green-400 font-bold"
                                            : isDone
                                                ? "text-zinc-700 dark:text-zinc-300"
                                                : "text-zinc-400",
                                    )}
                                >
                                    {t(step.labelKey)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}

function formatDate(iso: string | undefined | null): string {
    if (iso == null || iso === "") return "—";
    try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return iso;
        return d.toLocaleDateString(undefined, {
            month: "long",
            day: "numeric",
            year: "numeric",
        });
    } catch {
        return iso;
    }
}

function statusBadgeClass(status: string) {
    const s = (status || "").toLowerCase();
    if (s === "accepted_by_shipper") return "bg-green-600 text-white";
    if (s === "in_transit") return "bg-emerald-600 text-white";
    if (s === "delivered") return "bg-brand-primary text-white";
    if (s === "completed") return "bg-zinc-900 text-white";
    return "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
}

export function ShipmentTrackingSheet({
    shipmentId,
    open,
    onOpenChange,
}: ShipmentTrackingSheetProps) {
    const { t } = useTranslation();
    const searchId = shipmentId ? parseInt(shipmentId, 10) : undefined;
    const { data: trucks, isLoading, isError, error } = useTrackShip(open ? searchId : undefined);
    const { data: ship, isLoading: isShipLoading } = useShipDetail(
        open ? (shipmentId ?? "") : "",
    );

    const totalContainers = useMemo(() => {
        if (!trucks) return 0;
        return trucks.reduce((sum, t) => sum + t.ship_item.containers.length, 0);
    }, [trucks]);

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto flex flex-col">
                <SheetHeader className="border-b pb-4">
                    <SheetTitle className="flex items-center gap-2">
                        <MapPin className="h-5 w-5 text-brand-primary" />
                        {t('shipment_tracking')}
                    </SheetTitle>
                </SheetHeader>

                <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
                    {(isLoading || isShipLoading) && (
                        <div className="space-y-4">
                            <Skeleton className="h-48 w-full rounded-lg" />
                            <Skeleton className="h-20 w-full rounded-lg" />
                            <Skeleton className="h-64 w-full rounded-lg" />
                        </div>
                    )}

                    {isError && (
                        <div className="flex flex-col items-center justify-center py-12 text-center text-destructive">
                            <AlertCircle className="h-10 w-10 mb-2" />
                            <p className="font-semibold">{t('failed_load_tracking')}</p>
                            <p className="text-sm opacity-80">{error instanceof Error ? error.message : "An unexpected error occurred."}</p>
                        </div>
                    )}

                    {!isLoading && !isShipLoading && ship && (
                        <>
                            <div className="flex items-center justify-between flex-wrap gap-3">
                                <div className="flex items-center gap-3">
                                    <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                                        Shipment #{ship.id}
                                    </h2>
                                    {ship.tracking_number && (
                                        <p className="text-sm text-brand-primary font-mono font-medium">
                                            {ship.tracking_number}
                                        </p>
                                    )}
                                </div>
                                <Badge
                                    className={cn(
                                        "uppercase text-[10px] font-bold px-2 py-0.5",
                                        statusBadgeClass(ship.status),
                                    )}
                                >
                                    {ship.status.replace(/_/g, " ")}
                                </Badge>
                            </div>

                            <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
                                <CardContent className="p-6">
                                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                                        <div className="flex flex-col items-center md:items-start text-center md:text-left">
                                            <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest mb-1">{t('origin')}</span>
                                            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 capitalize">
                                                {ship.origin?.replace(/_/g, " ") || "N/A"}
                                            </h3>
                                            <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium mt-1">
                                                <Calendar className="h-3 w-3" />
                                                {formatDate(ship.pickup_date)}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-center">
                                            <div className="hidden md:block w-12 h-0.5 bg-brand-primary/20 rounded-full" />
                                            <Ship className="h-5 w-5 text-brand-primary mx-2" />
                                            <div className="hidden md:block w-12 h-0.5 bg-brand-primary/20 rounded-full" />
                                        </div>

                                        <div className="flex flex-col items-center md:items-end text-center md:text-right">
                                            <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest mb-1">{t('destination')}</span>
                                            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 capitalize">
                                                {ship.destination?.replace(/_/g, " ") || "N/A"}
                                            </h3>
                                            <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium mt-1">
                                                <Calendar className="h-3 w-3" />
                                                {formatDate(ship.delivery_date)}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-6 pt-6 border-t border-zinc-100 dark:border-zinc-800 flex justify-between gap-4">
                                        <div className="flex-1 text-center">
                                            <p className="text-[10px] uppercase font-bold text-zinc-400">{t('trucks')}</p>
                                            <p className="text-lg font-bold">{trucks?.length ?? 0}</p>
                                        </div>
                                        <div className="flex-1 text-center border-l border-zinc-100 dark:border-zinc-800">
                                            <p className="text-[10px] uppercase font-bold text-zinc-400">{t('containers')}</p>
                                            <p className="text-lg font-bold">{totalContainers}</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <StatusTimeline currentStatus={ship.status} />

                            {/* Live tracking map – all trucks */}
                            {trucks && trucks.length > 0 && (
                                <div className="space-y-2">
                                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                                        <MapPin className="h-4 w-4 text-brand-primary" />
                                        {t('live_tracking_map')}
                                    </h3>
                                    <TrackingMap trucks={trucks} height={340} />
                                </div>
                            )}

                            {trucks && trucks.length > 0 ? (
                                <div className="space-y-4 mt-10">
                                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                                        <Truck className="h-4 w-4 text-brand-primary" />
                                        {t('assigned_trucks')}
                                    </h3>
                                    <div className="space-y-6">
                                        {trucks.map((truck, i) => (
                                            <div key={truck.truck_id} className="mb-2">
                                                <TrackingTruckCard
                                                    truck={truck}
                                                    index={i}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center text-zinc-500">
                                    <div className="p-3 rounded-full bg-zinc-100 dark:bg-zinc-800 mb-3">
                                        <Truck className="h-6 w-6 opacity-40" />
                                    </div>
                                    <p className="text-sm">{t('no_truck_tracking_data')}</p>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}

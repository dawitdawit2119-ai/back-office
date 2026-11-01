"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  RefreshCw,
  Send,
  X,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  useAutoOffer,
  useCancelAllLoadOffers,
  useCancelLoadOffer,
  useLoadOffers,
} from "../../server/hooks/use-marketplace";
import { getApiErrorInfo } from "../../server/api-error";
import type { LoadOffer } from "../../server/marketplace-types";
import { formatCountdown, formatMoney, toNumber } from "./format";

const OFFER_STATUS_CLASS: Record<string, string> = {
  offered: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  declined: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300",
  expired: "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400",
  cancelled: "bg-zinc-100 text-zinc-500 border-zinc-200 line-through dark:bg-zinc-900",
};

type GroupState = "covered" | "open" | "exhausted";

interface OfferGroup {
  key: string;
  offers: LoadOffer[];
  state: GroupState;
  containers: LoadOffer["containers"];
  round: number;
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function RankingDetails({ details }: { details?: Record<string, unknown> | null }) {
  const { t } = useTranslation("pricing");
  if (!details || Object.keys(details).length === 0) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-[11px] text-brand-primary hover:underline"
        >
          <Info className="h-3 w-3" />
          {t("ranking_details")}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <p className="mb-2 text-xs font-semibold">{t("ranking_details")}</p>
        <dl className="space-y-1 text-xs">
          {Object.entries(details).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-zinc-500">{t(`rank_${k}`, { defaultValue: k.replace(/_/g, " ") })}</dt>
              <dd className="font-mono text-right break-all">
                {typeof v === "object" ? JSON.stringify(v) : String(v)}
              </dd>
            </div>
          ))}
        </dl>
      </PopoverContent>
    </Popover>
  );
}

interface LoadOffersPanelProps {
  shipId: string;
  shipStatus?: string | null;
  onConfirmPrice: () => void;
  isConfirming: boolean;
}

export function LoadOffersPanel({
  shipId,
  shipStatus,
  onConfirmPrice,
  isConfirming,
}: LoadOffersPanelProps) {
  const { t } = useTranslation("pricing");
  const canOffer = (shipStatus || "").toLowerCase() === "price_requested";
  const { data, isLoading, isError, error, refetch, isFetching } =
    useLoadOffers(shipId);
  const autoOffer = useAutoOffer(shipId);
  const cancelOne = useCancelLoadOffer(shipId);
  const cancelAll = useCancelAllLoadOffers(shipId);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [topN, setTopN] = useState("");
  const [ttl, setTtl] = useState("");
  const [confirmCancelAll, setConfirmCancelAll] = useState(false);

  const groups: OfferGroup[] = useMemo(() => {
    const map = new Map<string, LoadOffer[]>();
    (data?.items ?? []).forEach((o) => {
      const arr = map.get(o.group_key) ?? [];
      arr.push(o);
      map.set(o.group_key, arr);
    });
    return Array.from(map.entries()).map(([key, offers]) => {
      const sorted = [...offers].sort((a, b) => a.round - b.round || a.rank - b.rank);
      const state: GroupState = sorted.some((o) => o.status === "accepted")
        ? "covered"
        : sorted.some((o) => o.status === "offered")
          ? "open"
          : "exhausted";
      const containers =
        sorted.find((o) => o.containers?.length)?.containers ?? [];
      return {
        key,
        offers: sorted,
        state,
        containers,
        round: Math.max(...sorted.map((o) => o.round)),
      };
    });
  }, [data?.items]);

  const openCount = (data?.items ?? []).filter((o) => o.status === "offered").length;
  const exhausted = groups.filter((g) => g.state === "exhausted");
  const now = useNow(openCount > 0);
  const allCovered = !!data?.all_containers_covered;

  // An accepted offer creates a ship item: refresh the assignment views when that happens
  const qc = useQueryClient();
  const acceptedCount = (data?.items ?? []).filter((o) => o.status === "accepted").length;
  const prevAccepted = useRef<number | null>(null);
  useEffect(() => {
    if (prevAccepted.current !== null && acceptedCount !== prevAccepted.current) {
      qc.invalidateQueries({ queryKey: ["ship-items"] });
      qc.invalidateQueries({ queryKey: ["ship-containers"] });
    }
    prevAccepted.current = acceptedCount;
  }, [acceptedCount, qc]);

  const topNNum = topN.trim() ? Number(topN) : undefined;
  const ttlNum = ttl.trim() ? Number(ttl) : undefined;
  const topNInvalid =
    topNNum !== undefined && (!Number.isInteger(topNNum) || topNNum < 1 || topNNum > 20);
  const ttlInvalid =
    ttlNum !== undefined && (!Number.isInteger(ttlNum) || ttlNum < 1 || ttlNum > 1440);

  const submitAutoOffer = () => {
    if (topNInvalid || ttlInvalid) return;
    autoOffer.mutate(
      { top_n: topNNum, ttl_minutes: ttlNum },
      { onSuccess: () => setDialogOpen(false) },
    );
  };

  return (
    <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Zap className="h-5 w-5 text-brand-primary" />
            {t("load_offers_title")}
            {openCount > 0 && (
              <Badge variant="outline" className="ml-1 bg-amber-50 text-amber-700 border-amber-200">
                {t("open_offers_count", { count: openCount })}
              </Badge>
            )}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-label={t("refresh")}
            >
              <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
            </Button>
            {openCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setConfirmCancelAll(true)}
                disabled={cancelAll.isPending}
              >
                <X className="h-4 w-4 mr-1" />
                {t("cancel_all_open")}
              </Button>
            )}
            <Button
              size="sm"
              className="bg-brand-primary hover:bg-brand-primary/90 text-white"
              onClick={() => setDialogOpen(true)}
              disabled={!canOffer || autoOffer.isPending}
              title={!canOffer ? t("auto_offer_requires_price_requested") : undefined}
            >
              {autoOffer.isPending ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Send className="h-4 w-4 mr-1" />
              )}
              {t("auto_offer_button")}
            </Button>
          </div>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("load_offers_subtitle")}</p>
      </CardHeader>

      <CardContent className="space-y-4">
        {allCovered && canOffer && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-800 dark:bg-emerald-950/40">
            <div className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
              <div>
                <p className="font-medium text-emerald-900 dark:text-emerald-100">
                  {t("all_covered_title")}
                </p>
                <p className="text-emerald-800 dark:text-emerald-200">{t("all_covered_hint")}</p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={onConfirmPrice}
              disabled={isConfirming}
              className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
            >
              {isConfirming && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {t("confirm_price")}
            </Button>
          </div>
        )}

        {exhausted.length > 0 && canOffer && (
          <div className="flex items-start gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm dark:border-orange-800 dark:bg-orange-950/40">
            <AlertTriangle className="h-5 w-5 shrink-0 text-orange-600 mt-0.5" />
            <div>
              <p className="font-medium text-orange-900 dark:text-orange-100">
                {t("exhausted_title", { count: exhausted.length })}
              </p>
              <p className="text-orange-800 dark:text-orange-200">{t("exhausted_hint")}</p>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("loading")}
          </div>
        ) : isError ? (
          <p className="text-sm text-red-600">
            {getApiErrorInfo(error, t("load_offers_failed")).message}
          </p>
        ) : groups.length === 0 ? (
          <p className="py-4 text-center text-sm text-zinc-500">
            {canOffer ? t("no_offers_yet") : t("no_offers")}
          </p>
        ) : (
          <div className="space-y-4">
            {groups.map((g, gi) => (
              <div key={g.key} className="rounded-lg border">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-zinc-50 px-3 py-2 dark:bg-zinc-900">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold">{t("offer_group", { n: gi + 1 })}</span>
                    {g.containers.map((c) => (
                      <Badge key={c.id} variant="outline" className="font-mono text-[10px] h-5">
                        {c.container_number}
                        {c.is_returning && " ↩"}
                      </Badge>
                    ))}
                    <span className="text-xs text-zinc-500">{t("round_n", { n: g.round })}</span>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px]",
                      g.state === "covered" && OFFER_STATUS_CLASS.accepted,
                      g.state === "open" && OFFER_STATUS_CLASS.offered,
                      g.state === "exhausted" &&
                        "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300",
                    )}
                  >
                    {t(`group_state_${g.state}`)}
                  </Badge>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-left text-zinc-500">
                      <tr>
                        <th className="p-2 font-medium">{t("rank")}</th>
                        <th className="p-2 font-medium">{t("transporter")}</th>
                        <th className="p-2 font-medium">{t("score")}</th>
                        <th className="p-2 font-medium">{t("price")}</th>
                        <th className="p-2 font-medium">{t("price_source")}</th>
                        <th className="p-2 font-medium">{t("status")}</th>
                        <th className="p-2 font-medium">{t("expires")}</th>
                        <th className="p-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {g.offers.map((o) => {
                        const countdown =
                          o.status === "offered" ? formatCountdown(o.expires_at, now) : null;
                        const score = toNumber(o.score);
                        return (
                          <tr key={o.id} className="border-t align-top">
                            <td className="p-2 font-bold">#{o.rank}</td>
                            <td className="p-2">
                              <div className="font-medium">
                                {o.transporter_name || `#${o.transporter_id}`}
                              </div>
                              <RankingDetails details={o.ranking_details} />
                              {o.decline_reason && (
                                <p className="mt-1 text-[11px] text-red-600">
                                  {t("decline_reason")}: {o.decline_reason}
                                </p>
                              )}
                            </td>
                            <td className="p-2 font-mono">{score === null ? "—" : score.toFixed(3)}</td>
                            <td className="p-2">
                              <div className="font-semibold">
                                {formatMoney(o.total_price ?? o.offered_price, o.currency)}
                              </div>
                              {toNumber(o.returning_price) ? (
                                <div className="text-[10px] text-zinc-500">
                                  {t("incl_returning", {
                                    amount: formatMoney(o.returning_price, o.currency),
                                  })}
                                </div>
                              ) : null}
                            </td>
                            <td className="p-2">
                              <Badge variant="outline" className="text-[10px]">
                                {t(`price_source_${o.price_source}`)}
                              </Badge>
                            </td>
                            <td className="p-2">
                              <Badge
                                variant="outline"
                                className={cn("text-[10px]", OFFER_STATUS_CLASS[o.status])}
                              >
                                {t(`offer_status_${o.status}`)}
                              </Badge>
                            </td>
                            <td className="p-2 whitespace-nowrap">
                              {o.status === "offered" ? (
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1",
                                    countdown ? "text-amber-700" : "text-zinc-500",
                                  )}
                                >
                                  <Clock className="h-3 w-3" />
                                  {countdown ?? t("expiring")}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="p-2 text-right">
                              {o.status === "offered" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2 text-red-600 hover:bg-red-50"
                                  onClick={() => cancelOne.mutate(o.id)}
                                  disabled={cancelOne.isPending}
                                >
                                  {t("cancel")}
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Auto-offer dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("auto_offer_title")}</DialogTitle>
            <DialogDescription>{t("auto_offer_description")}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="auto-offer-top-n">{t("top_n")}</Label>
              <Input
                id="auto-offer-top-n"
                type="number"
                min={1}
                max={20}
                placeholder={t("default_placeholder")}
                value={topN}
                onChange={(e) => setTopN(e.target.value)}
              />
              {topNInvalid && <p className="text-xs text-red-600">{t("top_n_invalid")}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="auto-offer-ttl">{t("ttl_minutes")}</Label>
              <Input
                id="auto-offer-ttl"
                type="number"
                min={1}
                max={1440}
                placeholder={t("default_placeholder")}
                value={ttl}
                onChange={(e) => setTtl(e.target.value)}
              />
              {ttlInvalid && <p className="text-xs text-red-600">{t("ttl_invalid")}</p>}
            </div>
          </div>
          <p className="text-xs text-zinc-500">{t("auto_offer_hint")}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={submitAutoOffer}
              disabled={autoOffer.isPending || topNInvalid || ttlInvalid}
              className="bg-brand-primary hover:bg-brand-primary/90 text-white"
            >
              {autoOffer.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {t("send_offers")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel all confirmation */}
      <Dialog open={confirmCancelAll} onOpenChange={setConfirmCancelAll}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("cancel_all_title")}</DialogTitle>
            <DialogDescription>
              {t("cancel_all_description", { count: openCount })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmCancelAll(false)}>
              {t("keep_offers")}
            </Button>
            <Button
              variant="destructive"
              disabled={cancelAll.isPending}
              onClick={() =>
                cancelAll.mutate(undefined, {
                  onSettled: () => setConfirmCancelAll(false),
                })
              }
            >
              {cancelAll.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {t("cancel_all_open")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

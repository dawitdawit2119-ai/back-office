"use client";

import { useTranslation } from "react-i18next";
import { Calculator, Info, Loader2, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePriceEstimate } from "../../server/hooks/use-marketplace";
import { getApiErrorInfo } from "../../server/api-error";
import { formatMoney } from "./format";

const CONFIDENCE_CLASS: Record<string, string> = {
  contract: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300",
  high: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  medium: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  low: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300",
  none: "bg-zinc-50 text-zinc-600 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400",
};

export function PriceEstimateCard({ shipId }: { shipId: string }) {
  const { t } = useTranslation("pricing");
  const { data, isLoading, isError, error, refetch, isFetching } =
    usePriceEstimate(shipId);

  return (
    <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Calculator className="h-5 w-5 text-brand-primary" />
            {t("estimate_title")}
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label={t("refresh")}
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {t("estimate_subtitle")}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("loading")}
          </div>
        ) : isError ? (
          <p className="text-sm text-red-600">
            {getApiErrorInfo(error, t("estimate_failed")).message}
          </p>
        ) : !data ? null : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-brand-primary/20 bg-brand-primary/5 p-3">
                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                  {t("estimate_suggested")}
                </p>
                <p className="mt-1 text-xl font-bold text-brand-primary">
                  {formatMoney(data.suggested_price, data.currency)}
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                  {t("estimate_range")}
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {formatMoney(data.price_low, data.currency)} –{" "}
                  {formatMoney(data.price_high, data.currency)}
                </p>
              </div>
              <div className="rounded-lg border p-3 space-y-1">
                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                  {t("estimate_confidence")}
                </p>
                <Badge
                  variant="outline"
                  className={cn("text-xs", CONFIDENCE_CLASS[data.confidence])}
                >
                  {t(`confidence_${data.confidence}`)}
                </Badge>
                {data.data_points != null && (
                  <p className="text-[11px] text-zinc-500">
                    {t("estimate_data_points", { count: data.data_points })}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
              <span>
                {t("estimate_truck_loads")}: <b>{data.truck_loads}</b>
              </span>
              <span>
                {t("estimate_containers")}: <b>{data.container_count}</b>
              </span>
              <span>
                {t("estimate_returning_fee")}:{" "}
                <b>{formatMoney(data.returning_fee_total, data.currency)}</b>
              </span>
              <span>
                {t("estimate_fuel_surcharge")}: <b>{String(data.fuel_surcharge_pct)}%</b>
              </span>
              <span>{t("estimate_history_days", { count: data.history_days })}</span>
            </div>

            {data.loads?.length > 0 && (
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-900 text-left text-zinc-500">
                    <tr>
                      <th className="p-2 font-medium">{t("estimate_load")}</th>
                      <th className="p-2 font-medium">{t("container_size")}</th>
                      <th className="p-2 font-medium">{t("estimate_source")}</th>
                      <th className="p-2 font-medium">{t("estimate_range")}</th>
                      <th className="p-2 font-medium text-right">{t("estimate_suggested")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.loads.map((l) => (
                      <tr key={l.load_number} className="border-t">
                        <td className="p-2">
                          #{l.load_number} · {l.container_count}×
                          {l.is_returning && (
                            <Badge variant="outline" className="ml-1 h-4 px-1 text-[9px]">
                              {t("returning")}
                            </Badge>
                          )}
                        </td>
                        <td className="p-2">{t(`size_${l.container_size}`, { defaultValue: l.container_size })}</td>
                        <td className="p-2">
                          {l.price_source
                            ? t(`source_${l.price_source.replace(/\+/g, "_")}`, { defaultValue: l.price_source })
                            : "—"}
                        </td>
                        <td className="p-2">
                          {formatMoney(l.low, data.currency)} – {formatMoney(l.high, data.currency)}
                        </td>
                        <td className="p-2 text-right font-semibold">
                          {formatMoney(l.suggested, data.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {data.note && (
              <p className="flex items-start gap-2 text-xs text-zinc-500">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                {data.note}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

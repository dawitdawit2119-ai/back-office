"use client";

import { CheckCircle2, MinusCircle, PlusCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { formatDateTime, formatEtb, prettify } from "../../lib/format";
import {
  RELATED_HANDLED_KEYS,
  asStringList,
  isObj,
  num,
  relatedContainers,
  relatedPayment,
} from "../../lib/normalize";
import type { FieldValues } from "../../lib/types";

const norm = (s: string) => s.replace(/[\s-]/g, "").toUpperCase();

/**
 * Side-by-side comparison of what the uploader declared (or CS is editing) with the platform's
 * own records from `related`: ship containers vs declared containers, container weights vs the
 * packing-list total, payment total vs the receipt amount. Unknown related keys are listed generically.
 */
export function RelatedData({
  related,
  values,
  locale,
}: {
  related: Record<string, unknown> | null | undefined;
  values: FieldValues;
  locale: string;
}) {
  const { t } = useTranslation("verification");
  const containers = relatedContainers(related);
  const payment = relatedPayment(related);
  const declaredContainers = asStringList(values.container_numbers);
  const hasDeclaredContainers = "container_numbers" in values || declaredContainers.length > 0;

  const shipSet = new Set((containers ?? []).map((c) => norm(c.number)));
  const declaredSet = new Set(declaredContainers.map(norm));
  const missingOnDoc = (containers ?? []).filter((c) => !declaredSet.has(norm(c.number)));
  const extraOnDoc = declaredContainers.filter((c) => !shipSet.has(norm(c)));

  const weightSum =
    containers && containers.some((c) => c.gross_weight_kg !== null)
      ? containers.reduce((s, c) => s + (c.gross_weight_kg ?? 0), 0)
      : null;
  const declaredWeight = num(values.total_gross_weight_kg);
  const weightDiffPct =
    weightSum && declaredWeight !== null ? Math.abs(declaredWeight - weightSum) / Math.max(1, weightSum) : null;

  const declaredAmount = num(values.amount);
  const paymentTotal = payment ? payment.total : null;
  const amountDiff = paymentTotal !== null && declaredAmount !== null ? declaredAmount - paymentTotal : null;

  const shipRaw = related?.ship;
  const shipObj = isObj(shipRaw) ? shipRaw : null;
  const generic = Object.entries(related ?? {}).filter(
    ([k, v]) => !RELATED_HANDLED_KEYS.includes(k) && !(k === "ship" && containers) && v !== null && v !== undefined,
  );

  if (!containers && !payment && generic.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("related_none")}</p>;
  }

  return (
    <div className="space-y-4">
      {containers && (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="text-sm font-medium">
              {t("related_ship_containers")}
              {shipObj && num(shipObj.id) !== null && <span className="ml-1 text-xs text-muted-foreground">#{String(shipObj.id)}</span>}
            </h4>
            {hasDeclaredContainers && (
              <span
                className={cn(
                  "text-xs font-medium",
                  missingOnDoc.length || extraOnDoc.length ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400",
                )}
              >
                {missingOnDoc.length || extraOnDoc.length ? t("related_containers_differ") : t("related_containers_match")}
              </span>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs text-muted-foreground">{t("related_on_ship", { count: containers.length })}</p>
              <ul className="space-y-1">
                {containers.length === 0 && <li className="text-xs text-muted-foreground">—</li>}
                {containers.map((c) => {
                  const ok = declaredSet.has(norm(c.number));
                  return (
                    <li key={c.number} className="flex items-center justify-between gap-2 font-mono text-xs">
                      <span className="flex items-center gap-1">
                        {hasDeclaredContainers &&
                          (ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-label={t("related_matched")} />
                          ) : (
                            <MinusCircle className="h-3.5 w-3.5 text-rose-600" aria-label={t("related_missing_on_doc")} />
                          ))}
                        {c.number}
                      </span>
                      {c.gross_weight_kg !== null && <span className="text-muted-foreground">{c.gross_weight_kg.toLocaleString()} kg</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <p className="mb-1 text-xs text-muted-foreground">{t("related_on_document", { count: declaredContainers.length })}</p>
              <ul className="space-y-1">
                {declaredContainers.length === 0 && <li className="text-xs text-muted-foreground">—</li>}
                {declaredContainers.map((c, i) => {
                  const ok = shipSet.has(norm(c));
                  return (
                    <li key={`${c}-${i}`} className="flex items-center gap-1 font-mono text-xs">
                      {ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-label={t("related_matched")} />
                      ) : (
                        <PlusCircle className="h-3.5 w-3.5 text-rose-600" aria-label={t("related_extra_on_doc")} />
                      )}
                      {c}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          {(missingOnDoc.length > 0 || extraOnDoc.length > 0) && (
            <div className="space-y-0.5 text-xs">
              {missingOnDoc.length > 0 && (
                <p className="text-rose-700 dark:text-rose-300">
                  {t("related_missing_on_doc")}: <span className="font-mono">{missingOnDoc.map((c) => c.number).join(", ")}</span>
                </p>
              )}
              {extraOnDoc.length > 0 && (
                <p className="text-rose-700 dark:text-rose-300">
                  {t("related_extra_on_doc")}: <span className="font-mono">{extraOnDoc.join(", ")}</span>
                </p>
              )}
            </div>
          )}
          {weightSum !== null && "total_gross_weight_kg" in values && (
            <CompareRow
              label={t("related_weight")}
              left={`${t("related_weight_ship")}: ${weightSum.toLocaleString()} kg`}
              right={`${t("related_weight_declared")}: ${declaredWeight !== null ? `${declaredWeight.toLocaleString()} kg` : "—"}`}
              ok={weightDiffPct !== null ? weightDiffPct <= 0.05 : null}
              note={weightDiffPct !== null ? t("related_weight_diff", { pct: (weightDiffPct * 100).toFixed(1) }) : undefined}
            />
          )}
        </div>
      )}

      {payment && (
        <CompareRow
          label={t("related_payment")}
          left={`${t("related_payment_total")}: ${formatEtb(payment.total)}`}
          right={`${t("related_receipt_amount")}: ${formatEtb(declaredAmount)}`}
          ok={amountDiff !== null ? Math.abs(amountDiff) <= 1 : null}
          note={
            [
              amountDiff !== null && Math.abs(amountDiff) > 1 ? t("related_amount_diff", { diff: formatEtb(amountDiff) }) : null,
              payment.id !== null ? `${t("related_payment_id")} #${payment.id}` : null,
              payment.created_at ? `${t("related_payment_created")}: ${formatDateTime(payment.created_at, locale)}` : null,
            ]
              .filter(Boolean)
              .join(" · ") || undefined
          }
        />
      )}

      {generic.length > 0 && (
        <dl className="grid gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
          {generic.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-muted-foreground">{t(`related_key_${k}`, { defaultValue: prettify(k) })}</dt>
              <dd className="break-words font-mono">{renderGeneric(v)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function renderGeneric(v: unknown): string {
  if (Array.isArray(v)) return v.map((x) => (typeof x === "object" ? JSON.stringify(x) : String(x))).join(", ") || "—";
  if (isObj(v)) {
    return Object.entries(v)
      .filter(([, x]) => x !== null && x !== undefined && typeof x !== "object")
      .map(([k, x]) => `${prettify(k)}: ${String(x)}`)
      .join(" · ");
  }
  return String(v);
}

function CompareRow({
  label,
  left,
  right,
  ok,
  note,
}: {
  label: string;
  left: string;
  right: string;
  ok: boolean | null;
  note?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-2.5 text-sm",
        ok === false
          ? "border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/20"
          : ok === true
            ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20"
            : "border-zinc-200 dark:border-zinc-800",
      )}
    >
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="grid gap-1 sm:grid-cols-2">
        <span>{left}</span>
        <span className="font-medium">{right}</span>
      </div>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

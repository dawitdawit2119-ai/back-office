"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, formatMoney, formatPercent, toCents } from "../../lib/format";
import { useOrgNames, usePayable, useShipClaims } from "../../lib/hooks";
import type { Payable } from "../../lib/types";
import { FINANCE_BASE } from "../components/finance-nav";
import { isClaimHold, PayableActions } from "../components/payable-actions";
import {
  DetailGrid,
  ErrorState,
  LoadingState,
  MoneyText,
  PageHeader,
  RefreshButton,
  Section,
  SlaBadge,
  StatusBadge,
  WarningBox,
} from "../components/shared";

function BreakdownRow({ label, value, currency, negative, bold }: {
  label: string;
  value: Payable["net_amount"];
  currency: string;
  negative?: boolean;
  bold?: boolean;
}) {
  return (
    <div className={`flex justify-between gap-4 py-1 text-sm ${bold ? "border-t pt-2 text-base font-bold" : ""}`}>
      <span>{label}</span>
      <span className={`tabular-nums ${negative && toCents(value) > 0 ? "text-red-700" : ""}`}>
        {negative && toCents(value) > 0 ? "− " : ""}
        {formatMoney(value, currency)}
      </span>
    </div>
  );
}

function ClaimsSection({ payable }: { payable: Payable }) {
  const { t } = useTranslation("finance");
  const { data, isLoading, error, refetch } = useShipClaims(payable.ship_id);
  const claims = (data?.items ?? []).filter(
    (c) => c.payable_id === payable.id || (c.ship_item_id !== null && c.ship_item_id === payable.ship_item_id),
  );
  const open = claims.filter((c) => ["submitted", "under_review"].includes(c.status));
  return (
    <Section title={t("claims_on_payable")}>
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : claims.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("no_claims")}</p>
      ) : (
        <div className="space-y-3">
          {open.length > 0 ? <WarningBox>{t("open_claims_block_approval", { count: open.length })}</WarningBox> : null}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("claim")}</TableHead>
                <TableHead>{t("status")}</TableHead>
                <TableHead className="text-right">{t("claimed_amount")}</TableHead>
                <TableHead className="text-right">{t("approved_amount")}</TableHead>
                <TableHead className="text-right">{t("deduction")}</TableHead>
                <TableHead>{t("deduction_applied")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {claims.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.claim_number}</TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={c.claimed_amount} currency={c.currency} />
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={c.approved_amount} currency={c.currency} />
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={c.deduction_amount} currency={c.currency} />
                  </TableCell>
                  <TableCell className="text-xs">
                    {c.deduction_applied_at ? formatDateTime(c.deduction_applied_at) : t("not_yet")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Section>
  );
}

export function PayableDetailView({ id }: { id: number }) {
  const { t } = useTranslation("finance");
  const orgName = useOrgNames("transporter");
  const { data: p, isLoading, isFetching, error, refetch } = usePayable(id);

  if (isLoading) return <LoadingState />;
  if (error || !p) return <ErrorState error={error} onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <Link href={`${FINANCE_BASE}/payables`} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />
        {t("back_to_payables")}
      </Link>
      <PageHeader
        title={t("payable_title", { id: p.id })}
        description={orgName(p.organization_id)}
        actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={p.status} />
        <SlaBadge dueAt={p.due_at} settled={p.status === "paid"} />
        {p.sla_breached_at ? (
          <span className="text-xs text-red-700">{t("sla_breached_at", { time: formatDateTime(p.sla_breached_at) })}</span>
        ) : null}
      </div>

      {p.status === "on_hold" ? (
        <WarningBox tone={isClaimHold(p) ? "danger" : "warning"} title={isClaimHold(p) ? t("claim_hold") : t("on_hold")}>
          <p>{p.hold_reason}</p>
          {isClaimHold(p) ? <p className="mt-1">{t("claim_hold_help")}</p> : null}
        </WarningBox>
      ) : null}

      <PayableActions payable={p} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title={t("amount_breakdown")}>
          <BreakdownRow label={t("gross_freight")} value={p.gross_freight} currency={p.currency} />
          <BreakdownRow label={t("returning_fee")} value={p.returning_fee} currency={p.currency} />
          <BreakdownRow label={t("gross_amount")} value={p.gross_amount} currency={p.currency} bold />
          <BreakdownRow
            label={t("commission_line", {
              rate: formatPercent(p.commission_rate, true),
              vat: formatPercent(p.commission_vat_rate, true),
            })}
            value={p.commission_deducted}
            currency={p.currency}
            negative
          />
          <BreakdownRow label={t("fuel_advance_deducted")} value={p.fuel_advance_deducted} currency={p.currency} negative />
          <BreakdownRow label={t("claim_deducted")} value={p.claim_deducted} currency={p.currency} negative />
          <BreakdownRow label={t("net_amount")} value={p.net_amount} currency={p.currency} bold />
          <p className="mt-2 text-xs text-muted-foreground">
            {t("commission_detail", {
              amount: formatMoney(p.commission_amount, p.currency),
              vat: formatMoney(p.commission_vat, p.currency),
            })}
            {p.commission_prepaid ? ` · ${t("commission_prepaid")}` : ""}
          </p>
        </Section>

        <Section title={t("details")}>
          <DetailGrid
            items={[
              { label: t("ship_id"), value: `#${p.ship_id}` },
              { label: t("ship_item_id"), value: `#${p.ship_item_id}` },
              { label: t("delivered_at"), value: formatDateTime(p.delivered_at) },
              { label: t("due_at"), value: formatDateTime(p.due_at) },
              { label: t("approved_at"), value: formatDateTime(p.approved_at) },
              { label: t("paid_at"), value: formatDateTime(p.paid_at) },
              {
                label: t("payout"),
                value: p.payout_id ? (
                  <Link className="text-primary hover:underline" href={`${FINANCE_BASE}/payouts/${p.payout_id}`}>
                    #{p.payout_id}
                  </Link>
                ) : (
                  "—"
                ),
              },
            ]}
          />
        </Section>
      </div>

      <ClaimsSection payable={p} />
    </div>
  );
}

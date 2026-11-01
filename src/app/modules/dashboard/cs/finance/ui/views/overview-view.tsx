"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCents, formatDateTime, toCents, todayAddis } from "../../lib/format";
import { usePayoutSummary } from "../../lib/hooks";
import type { PayoutSummaryRow } from "../../lib/types";
import { FINANCE_BASE } from "../components/finance-nav";
import {
  ErrorState,
  Field,
  LoadingState,
  MoneyText,
  PageHeader,
  RefreshButton,
  Section,
  StatusBadge,
  WarningBox,
} from "../components/shared";

function Stat({ label, count, cents, tone }: { label: string; count: number; cents: number; tone?: "danger" | "ok" }) {
  return (
    <Card className={tone === "danger" && count > 0 ? "border-red-300 bg-red-50 dark:bg-red-950/30" : undefined}>
      <CardContent className="p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{count}</p>
        <p className="text-sm tabular-nums text-muted-foreground">{formatCents(cents)}</p>
      </CardContent>
    </Card>
  );
}

function sum(rows: PayoutSummaryRow[]) {
  return {
    count: rows.reduce((s, r) => s + r.count, 0),
    cents: rows.reduce((s, r) => s + toCents(r.amount), 0),
  };
}

function RowsTable({ rows }: { rows: PayoutSummaryRow[] }) {
  const { t } = useTranslation("finance");
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{t("none")}</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("method")}</TableHead>
          <TableHead>{t("status")}</TableHead>
          <TableHead className="text-right">{t("count")}</TableHead>
          <TableHead className="text-right">{t("amount")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={`${r.method}-${r.status}`}>
            <TableCell className="text-xs">{t(`method_${r.method}`, { defaultValue: r.method })}</TableCell>
            <TableCell>
              <StatusBadge status={r.status} />
            </TableCell>
            <TableCell className="text-right">{r.count}</TableCell>
            <TableCell className="text-right">
              <MoneyText value={r.amount} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function OverviewView() {
  const { t } = useTranslation("finance");
  const [day, setDay] = useState(todayAddis());
  const { data, isLoading, isFetching, error, refetch } = usePayoutSummary(day);

  const pastSlaCount = Number(data?.payables_past_sla?.count ?? 0);
  const pastSlaCents = toCents((data?.payables_past_sla?.amount as string | number | undefined) ?? 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("finance_title")}
        description={t("summary_desc")}
        actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}
      />
      <div className="max-w-xs">
        <Field label={t("day")} htmlFor="summary-day" hint={data ? t("timezone_hint", { tz: data.timezone }) : undefined}>
          <Input id="summary-day" type="date" value={day} max={todayAddis()} onChange={(e) => setDay(e.target.value || todayAddis())} />
        </Field>
      </div>
      {isLoading ? (
        <LoadingState />
      ) : error || !data ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          {pastSlaCount > 0 ? (
            <WarningBox tone="danger" title={t("past_sla_title")}>
              {t("past_sla_body", { count: pastSlaCount, amount: formatCents(pastSlaCents) })}{" "}
              <Link className="font-medium underline" href={`${FINANCE_BASE}/payables`}>
                {t("open_payables")}
              </Link>
            </WarningBox>
          ) : null}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={t("summary_created")} {...sum(data.created)} />
            <Stat label={t("summary_sent")} {...sum(data.sent)} />
            <Stat label={t("summary_failed")} tone="danger" {...sum(data.failed)} />
            <Stat label={t("payables_past_sla")} tone="danger" count={pastSlaCount} cents={pastSlaCents} />
          </div>
          <Section title={t("in_flight_now")}>
            {data.in_flight_now.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("none")}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead className="text-right">{t("count")}</TableHead>
                    <TableHead className="text-right">{t("amount")}</TableHead>
                    <TableHead>{t("oldest_processing_since")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.in_flight_now.map((r) => (
                    <TableRow key={r.status}>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="text-right">{r.count}</TableCell>
                      <TableCell className="text-right">
                        <MoneyText value={r.amount} />
                      </TableCell>
                      <TableCell className="text-xs">{formatDateTime(r.oldest_processing_since)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Section title={t("summary_created")}>
              <RowsTable rows={data.created} />
            </Section>
            <Section title={t("summary_sent")}>
              <RowsTable rows={data.sent} />
            </Section>
            <Section title={t("summary_failed")}>
              <RowsTable rows={data.failed} />
            </Section>
          </div>
        </>
      )}
    </div>
  );
}

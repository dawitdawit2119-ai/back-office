"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "../../lib/format";
import { useInvoices, useOrgNames } from "../../lib/hooks";
import { INVOICE_STATUSES, type InvoiceFilters, type InvoiceStatus } from "../../lib/types";
import { FINANCE_BASE } from "../components/finance-nav";
import {
  Field,
  FilterBar,
  MoneyText,
  NativeSelect,
  OrgSelect,
  PageHeader,
  Pager,
  parseId,
  QueryState,
  RefreshButton,
  StatusBadge,
} from "../components/shared";

const DEFAULT_FILTERS: InvoiceFilters = { page: 1, per_page: 20 };

export function InvoicesView() {
  const { t } = useTranslation("finance");
  const [filters, setFilters] = useState<InvoiceFilters>(DEFAULT_FILTERS);
  const [shipInput, setShipInput] = useState("");
  const orgName = useOrgNames("shipper");
  const { data, isLoading, isFetching, error, refetch } = useInvoices(filters);
  const items = data?.items ?? [];
  const update = (patch: Partial<InvoiceFilters>) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("invoices_title")}
        description={t("invoices_desc")}
        actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}
      />
      <FilterBar
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setShipInput("");
        }}
      >
        <Field label={t("status")} htmlFor="inv-status">
          <NativeSelect
            id="inv-status"
            value={filters.status ?? ""}
            onChange={(e) => update({ status: (e.target.value || undefined) as InvoiceStatus | undefined })}
          >
            <option value="">{t("all")}</option>
            {INVOICE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status_${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("shipper")} htmlFor="inv-shipper">
          <OrgSelect id="inv-shipper" type="shipper" value={filters.shipper_id} onChange={(v) => update({ shipper_id: v })} />
        </Field>
        <Field label={t("ship_id")} htmlFor="inv-ship">
          <Input
            id="inv-ship"
            inputMode="numeric"
            value={shipInput}
            onChange={(e) => setShipInput(e.target.value)}
            onBlur={() => update({ ship_id: parseId(shipInput) })}
            onKeyDown={(e) => e.key === "Enter" && update({ ship_id: parseId(shipInput) })}
          />
        </Field>
      </FilterBar>

      <QueryState isLoading={isLoading} error={error} isEmpty={items.length === 0} onRetry={() => refetch()}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("invoice_number")}</TableHead>
              <TableHead>{t("shipper")}</TableHead>
              <TableHead>{t("billing_cycle")}</TableHead>
              <TableHead>{t("ship_or_period")}</TableHead>
              <TableHead className="text-right">{t("amount")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("due_date")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((inv) => (
              <TableRow key={inv.id}>
                <TableCell>
                  <Link className="font-medium text-primary hover:underline" href={`${FINANCE_BASE}/invoices/${inv.id}`}>
                    {inv.invoice_number ?? t("draft_invoice", { id: inv.id })}
                  </Link>
                </TableCell>
                <TableCell className="max-w-48 truncate">{orgName(inv.organization_id)}</TableCell>
                <TableCell className="text-xs">{t(`cycle_${inv.billing_cycle}`)}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">
                  {inv.ship_id ? t("ship_short", { id: inv.ship_id }) : `${formatDate(inv.period_start)} – ${formatDate(inv.period_end)}`}
                </TableCell>
                <TableCell className="text-right">
                  <MoneyText value={inv.amount} currency={inv.currency} className="font-medium" />
                </TableCell>
                <TableCell>
                  <StatusBadge status={inv.status} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">{formatDate(inv.due_date)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager
          page={data?.page ?? filters.page}
          pages={data?.pages ?? 1}
          total={data?.total ?? 0}
          busy={isFetching}
          onPage={(page) => update({ page })}
        />
      </QueryState>
    </div>
  );
}

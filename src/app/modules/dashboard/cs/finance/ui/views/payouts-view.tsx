"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "../../lib/format";
import { useOrgNames, usePayouts } from "../../lib/hooks";
import {
  PAYOUT_PURPOSES,
  PAYOUT_STATUSES,
  type PayoutFilters,
  type PayoutPurpose,
  type PayoutStatus,
} from "../../lib/types";
import { FINANCE_BASE } from "../components/finance-nav";
import { PayoutActions } from "../components/payout-actions";
import {
  Field,
  FilterBar,
  MoneyText,
  NativeSelect,
  OrgSelect,
  PageHeader,
  Pager,
  QueryState,
  RefreshButton,
  StatusBadge,
} from "../components/shared";

const DEFAULT_FILTERS: PayoutFilters = { page: 1, per_page: 20 };

export function PayoutsView() {
  const { t } = useTranslation("finance");
  const [filters, setFilters] = useState<PayoutFilters>(DEFAULT_FILTERS);
  const [batchInput, setBatchInput] = useState("");
  const orgName = useOrgNames("transporter");
  const { data, isLoading, isFetching, error, refetch } = usePayouts(filters);
  const items = data?.items ?? [];
  const update = (patch: Partial<PayoutFilters>) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("payouts_title")}
        description={t("payouts_desc")}
        actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}
      />
      <FilterBar
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setBatchInput("");
        }}
      >
        <Field label={t("status")} htmlFor="po-status">
          <NativeSelect
            id="po-status"
            value={filters.status ?? ""}
            onChange={(e) => update({ status: (e.target.value || undefined) as PayoutStatus | undefined })}
          >
            <option value="">{t("all")}</option>
            {PAYOUT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status_${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("purpose")} htmlFor="po-purpose">
          <NativeSelect
            id="po-purpose"
            value={filters.purpose ?? ""}
            onChange={(e) => update({ purpose: (e.target.value || undefined) as PayoutPurpose | undefined })}
          >
            <option value="">{t("all")}</option>
            {PAYOUT_PURPOSES.map((p) => (
              <option key={p} value={p}>
                {t(`purpose_${p}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("transporter")} htmlFor="po-transporter">
          <OrgSelect
            id="po-transporter"
            type="transporter"
            value={filters.transporter_id}
            onChange={(v) => update({ transporter_id: v })}
          />
        </Field>
        <Field label={t("batch_reference")} htmlFor="po-batch">
          <Input
            id="po-batch"
            value={batchInput}
            onChange={(e) => setBatchInput(e.target.value)}
            onBlur={() => update({ batch_reference: batchInput.trim() || undefined })}
            onKeyDown={(e) => e.key === "Enter" && update({ batch_reference: batchInput.trim() || undefined })}
          />
        </Field>
      </FilterBar>

      <QueryState isLoading={isLoading} error={error} isEmpty={items.length === 0} onRetry={() => refetch()}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("id")}</TableHead>
              <TableHead>{t("transporter")}</TableHead>
              <TableHead>{t("purpose")}</TableHead>
              <TableHead>{t("method")}</TableHead>
              <TableHead className="text-right">{t("amount")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("reference")}</TableHead>
              <TableHead>{t("created_at")}</TableHead>
              <TableHead>{t("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <Link className="font-medium text-primary hover:underline" href={`${FINANCE_BASE}/payouts/${p.id}`}>
                    #{p.id}
                  </Link>
                </TableCell>
                <TableCell className="max-w-48 truncate">{orgName(p.organization_id)}</TableCell>
                <TableCell className="text-xs">{t(`purpose_${p.purpose}`)}</TableCell>
                <TableCell className="text-xs">
                  {t(`method_${p.method}`)}
                  <div className="text-muted-foreground">{t(`provider_${p.provider}`, { defaultValue: p.provider })}</div>
                </TableCell>
                <TableCell className="text-right">
                  <MoneyText value={p.amount} currency={p.currency} className="font-medium" />
                </TableCell>
                <TableCell>
                  <StatusBadge status={p.status} />
                </TableCell>
                <TableCell className="max-w-40 truncate text-xs">
                  {p.provider_reference || p.batch_reference || p.reference || "—"}
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">{formatDateTime(p.created_at)}</TableCell>
                <TableCell>
                  <PayoutActions payout={p} compact />
                </TableCell>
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

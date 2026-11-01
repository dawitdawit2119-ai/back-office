"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCents, formatDateTime, toCents } from "../../lib/format";
import { useOrgNames, usePayables } from "../../lib/hooks";
import { PAYABLE_STATUSES, type Payable, type PayableFilters, type PayableStatus } from "../../lib/types";
import { CreatePayoutDialog } from "../components/create-payout-dialog";
import { FINANCE_BASE } from "../components/finance-nav";
import { isClaimHold, PayableActions } from "../components/payable-actions";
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
  SlaBadge,
  StatusBadge,
} from "../components/shared";

const DEFAULT_FILTERS: PayableFilters = { page: 1, per_page: 20 };

export function PayablesView() {
  const { t } = useTranslation("finance");
  const [filters, setFilters] = useState<PayableFilters>(DEFAULT_FILTERS);
  const [shipInput, setShipInput] = useState("");
  const [selected, setSelected] = useState<Map<number, Payable>>(new Map());
  const [payoutOpen, setPayoutOpen] = useState(false);
  const orgName = useOrgNames("transporter");
  const { data, isLoading, isFetching, error, refetch } = usePayables(filters);
  const items = useMemo(() => data?.items ?? [], [data]);

  const update = (patch: Partial<PayableFilters>) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  const selectable = (p: Payable) => p.status === "approved" && p.payout_id === null;
  const toggle = (p: Payable, on: boolean) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (on) next.set(p.id, p);
      else next.delete(p.id);
      return next;
    });
  const pageSelectable = items.filter(selectable);
  const allOnPage = pageSelectable.length > 0 && pageSelectable.every((p) => selected.has(p.id));
  const toggleAll = (on: boolean) =>
    setSelected((prev) => {
      const next = new Map(prev);
      pageSelectable.forEach((p) => (on ? next.set(p.id, p) : next.delete(p.id)));
      return next;
    });
  const selectedList = Array.from(selected.values());
  const selectedCents = selectedList.reduce((s, p) => s + toCents(p.net_amount), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("payables_title")}
        description={t("payables_desc")}
        actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}
      />

      <FilterBar
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setShipInput("");
        }}
      >
        <Field label={t("status")} htmlFor="pay-status">
          <NativeSelect
            id="pay-status"
            value={filters.status ?? ""}
            onChange={(e) => update({ status: (e.target.value || undefined) as PayableStatus | undefined })}
          >
            <option value="">{t("all")}</option>
            {PAYABLE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status_${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("transporter")} htmlFor="pay-transporter">
          <OrgSelect
            id="pay-transporter"
            type="transporter"
            value={filters.transporter_id}
            onChange={(v) => update({ transporter_id: v })}
          />
        </Field>
        <Field label={t("ship_id")} htmlFor="pay-ship">
          <Input
            id="pay-ship"
            inputMode="numeric"
            value={shipInput}
            onChange={(e) => setShipInput(e.target.value)}
            onBlur={() => update({ ship_id: parseId(shipInput) })}
            onKeyDown={(e) => e.key === "Enter" && update({ ship_id: parseId(shipInput) })}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <Button
            size="sm"
            variant={filters.due ? "default" : "outline"}
            onClick={() => update({ due: filters.due ? undefined : true, overdue: undefined })}
          >
            {t("due_today")}
          </Button>
          <Button
            size="sm"
            variant={filters.overdue ? "destructive" : "outline"}
            onClick={() => update({ overdue: filters.overdue ? undefined : true, due: undefined })}
          >
            {t("overdue")}
          </Button>
        </div>
      </FilterBar>

      {selectedList.length > 0 ? (
        <div className="sticky top-0 z-10 flex flex-col gap-2 rounded-md border bg-background p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm">
            {t("selected_summary", { count: selectedList.length, amount: formatCents(selectedCents) })}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Map())}>
              {t("clear_selection")}
            </Button>
            <Button size="sm" onClick={() => setPayoutOpen(true)}>
              <Banknote className="mr-2 h-4 w-4" />
              {t("create_payout")}
            </Button>
          </div>
        </div>
      ) : null}

      <QueryState isLoading={isLoading} error={error} isEmpty={items.length === 0} onRetry={() => refetch()}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8">
                <Checkbox
                  aria-label={t("select_all_approved")}
                  checked={allOnPage}
                  disabled={pageSelectable.length === 0}
                  onCheckedChange={(v) => toggleAll(v === true)}
                />
              </TableHead>
              <TableHead>{t("id")}</TableHead>
              <TableHead>{t("transporter")}</TableHead>
              <TableHead>{t("ship_item")}</TableHead>
              <TableHead className="text-right">{t("net_amount")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("due_at")}</TableHead>
              <TableHead>{t("sla")}</TableHead>
              <TableHead>{t("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((p) => (
              <TableRow key={p.id} className={p.sla_breached_at && p.status !== "paid" ? "bg-red-50/60 dark:bg-red-950/20" : ""}>
                <TableCell>
                  <Checkbox
                    aria-label={t("select_payable", { id: p.id })}
                    disabled={!selectable(p)}
                    checked={selected.has(p.id)}
                    onCheckedChange={(v) => toggle(p, v === true)}
                  />
                </TableCell>
                <TableCell>
                  <Link className="font-medium text-primary hover:underline" href={`${FINANCE_BASE}/payables/${p.id}`}>
                    #{p.id}
                  </Link>
                </TableCell>
                <TableCell className="max-w-48 truncate">{orgName(p.organization_id)}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">
                  {t("ship_short", { id: p.ship_id })} / {t("item_short", { id: p.ship_item_id })}
                </TableCell>
                <TableCell className="text-right">
                  <MoneyText value={p.net_amount} currency={p.currency} className="font-medium" />
                  {toCents(p.claim_deducted) > 0 ? (
                    <div className="text-xs text-orange-700">
                      {t("claim_deducted_short", { amount: formatCents(toCents(p.claim_deducted), p.currency) })}
                    </div>
                  ) : null}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    <StatusBadge status={p.status} />
                    {isClaimHold(p) ? <span className="text-xs text-orange-700">{t("claim_hold")}</span> : null}
                    {p.payout_id ? (
                      <Link className="text-xs text-primary hover:underline" href={`${FINANCE_BASE}/payouts/${p.payout_id}`}>
                        {t("payout_short", { id: p.payout_id })}
                      </Link>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">{formatDateTime(p.due_at)}</TableCell>
                <TableCell>
                  <SlaBadge dueAt={p.due_at} settled={p.status === "paid"} />
                </TableCell>
                <TableCell>
                  <PayableActions payable={p} compact />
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

      <CreatePayoutDialog
        open={payoutOpen}
        onOpenChange={setPayoutOpen}
        payables={selectedList}
        onCreated={() => {
          setPayoutOpen(false);
          setSelected(new Map());
        }}
      />
    </div>
  );
}

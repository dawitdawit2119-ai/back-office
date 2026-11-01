"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { financeApi } from "../../lib/api";
import { formatDateTime, formatMoney, MONEY_PATTERN, toCents } from "../../lib/format";
import { useFinanceMutation, useFuelAdvances, useOrgNames } from "../../lib/hooks";
import {
  FUEL_ADVANCE_STATUSES,
  type FuelAdvance,
  type FuelAdvanceFilters,
  type FuelAdvanceStatus,
} from "../../lib/types";
import { FINANCE_BASE } from "../components/finance-nav";
import {
  EMPTY_TARGET,
  PayoutTargetFields,
  toPayoutTarget,
  validateTarget,
  type TargetState,
} from "../components/payout-target-fields";
import {
  ConfirmDialog,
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
  Textarea,
  useNotify,
} from "../components/shared";

const DEFAULT_FILTERS: FuelAdvanceFilters = { page: 1, per_page: 20 };

type Action = "approve" | "reject" | "disburse" | null;

function FuelAdvanceActions({ adv }: { adv: FuelAdvance }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const [action, setAction] = useState<Action>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [target, setTarget] = useState<TargetState>(EMPTY_TARGET);

  const approve = useFinanceMutation((v: string | null) => financeApi.approveFuelAdvance(adv.id, v));
  const reject = useFinanceMutation((v: string) => financeApi.rejectFuelAdvance(adv.id, v));
  const disburse = useFinanceMutation(() => financeApi.disburseFuelAdvance(adv.id, toPayoutTarget(target)));

  const close = () => {
    setAction(null);
    setAmount("");
    setReason("");
    setTarget(EMPTY_TARGET);
  };

  const amountError = (() => {
    if (!amount.trim()) return null;
    if (!MONEY_PATTERN.test(amount.trim()) || toCents(amount) <= 0) return t("invalid_amount");
    if (toCents(amount) > toCents(adv.max_allowed)) return t("amount_above_max", { max: formatMoney(adv.max_allowed, adv.currency) });
    return null;
  })();
  const targetError = validateTarget(target);
  const disburseAmount = adv.approved_amount ?? adv.requested_amount;

  return (
    <div className="flex flex-wrap gap-2">
      {adv.status === "requested" ? (
        <>
          <Button size="sm" onClick={() => setAction("approve")}>
            {t("approve")}
          </Button>
          <Button size="sm" variant="outline" className="text-red-700" onClick={() => setAction("reject")}>
            {t("reject")}
          </Button>
        </>
      ) : null}
      {adv.status === "approved" && !adv.payout_id ? (
        <Button size="sm" onClick={() => setAction("disburse")}>
          {t("disburse")}
        </Button>
      ) : null}

      <ConfirmDialog
        open={action === "approve"}
        onOpenChange={(o) => !o && close()}
        title={t("approve_advance_title", { id: adv.id })}
        description={t("approve_advance_desc", {
          requested: formatMoney(adv.requested_amount, adv.currency),
          max: formatMoney(adv.max_allowed, adv.currency),
        })}
        confirmLabel={t("approve_amount", {
          amount: formatMoney(amount.trim() && !amountError ? amount : adv.requested_amount, adv.currency),
        })}
        pending={approve.isPending}
        confirmDisabled={!!amountError}
        onConfirm={() =>
          approve.mutate(amount.trim() || null, {
            onSuccess: () => {
              notify.success("toast_advance_approved", { id: adv.id });
              close();
            },
            onError: notify.error,
          })
        }
      >
        <Field
          label={t("approved_amount_optional")}
          htmlFor={`adv-amount-${adv.id}`}
          hint={t("approved_amount_hint")}
          error={amountError}
        >
          <Input
            id={`adv-amount-${adv.id}`}
            inputMode="decimal"
            placeholder={String(adv.requested_amount)}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={action === "reject"}
        onOpenChange={(o) => !o && close()}
        title={t("reject_advance_title", { id: adv.id })}
        confirmLabel={t("reject")}
        destructive
        pending={reject.isPending}
        confirmDisabled={!reason.trim()}
        onConfirm={() =>
          reject.mutate(reason.trim(), {
            onSuccess: () => {
              notify.success("toast_advance_rejected", { id: adv.id });
              close();
            },
            onError: notify.error,
          })
        }
      >
        <Field label={t("reason")} htmlFor={`adv-reject-${adv.id}`}>
          <Textarea id={`adv-reject-${adv.id}`} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={action === "disburse"}
        onOpenChange={(o) => !o && close()}
        title={t("disburse_advance_title", { id: adv.id })}
        description={t("disburse_advance_desc", { amount: formatMoney(disburseAmount, adv.currency) })}
        confirmLabel={t("disburse_amount", { amount: formatMoney(disburseAmount, adv.currency) })}
        pending={disburse.isPending}
        confirmDisabled={!!targetError}
        onConfirm={() =>
          disburse.mutate(undefined, {
            onSuccess: (res) => {
              notify.success("toast_advance_disbursed", { id: adv.id, payout: res?.result?.payout?.id ?? "" });
              close();
            },
            onError: notify.error,
          })
        }
      >
        <PayoutTargetFields idPrefix={`adv-${adv.id}`} value={target} onChange={setTarget} transporterId={adv.organization_id} />
        {targetError ? <p className="text-xs text-red-600">{t(targetError, { min: 10 })}</p> : null}
      </ConfirmDialog>
    </div>
  );
}

export function FuelAdvancesView() {
  const { t } = useTranslation("finance");
  const [filters, setFilters] = useState<FuelAdvanceFilters>(DEFAULT_FILTERS);
  const [itemInput, setItemInput] = useState("");
  const orgName = useOrgNames("transporter");
  const { data, isLoading, isFetching, error, refetch } = useFuelAdvances(filters);
  const items = data?.items ?? [];
  const update = (patch: Partial<FuelAdvanceFilters>) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("fuel_advances_title")}
        description={t("fuel_advances_desc")}
        actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}
      />
      <FilterBar
        onReset={() => {
          setFilters(DEFAULT_FILTERS);
          setItemInput("");
        }}
      >
        <Field label={t("status")} htmlFor="adv-status">
          <NativeSelect
            id="adv-status"
            value={filters.status ?? ""}
            onChange={(e) => update({ status: (e.target.value || undefined) as FuelAdvanceStatus | undefined })}
          >
            <option value="">{t("all")}</option>
            {FUEL_ADVANCE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status_${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("transporter")} htmlFor="adv-transporter">
          <OrgSelect id="adv-transporter" type="transporter" value={filters.transporter_id} onChange={(v) => update({ transporter_id: v })} />
        </Field>
        <Field label={t("ship_item_id")} htmlFor="adv-item">
          <Input
            id="adv-item"
            inputMode="numeric"
            value={itemInput}
            onChange={(e) => setItemInput(e.target.value)}
            onBlur={() => update({ ship_item_id: parseId(itemInput) })}
            onKeyDown={(e) => e.key === "Enter" && update({ ship_item_id: parseId(itemInput) })}
          />
        </Field>
      </FilterBar>

      <QueryState isLoading={isLoading} error={error} isEmpty={items.length === 0} onRetry={() => refetch()}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("id")}</TableHead>
              <TableHead>{t("transporter")}</TableHead>
              <TableHead>{t("ship_item")}</TableHead>
              <TableHead className="text-right">{t("requested_amount")}</TableHead>
              <TableHead className="text-right">{t("approved_amount")}</TableHead>
              <TableHead className="text-right">{t("max_allowed")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("created_at")}</TableHead>
              <TableHead>{t("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-medium">#{a.id}</TableCell>
                <TableCell className="max-w-48 truncate">{orgName(a.organization_id)}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">
                  {t("ship_short", { id: a.ship_id })} / {t("item_short", { id: a.ship_item_id })}
                </TableCell>
                <TableCell className="text-right">
                  <MoneyText value={a.requested_amount} currency={a.currency} />
                  {a.reason ? <div className="max-w-48 truncate text-xs text-muted-foreground">{a.reason}</div> : null}
                </TableCell>
                <TableCell className="text-right">
                  <MoneyText value={a.approved_amount} currency={a.currency} />
                </TableCell>
                <TableCell className="text-right text-xs">
                  <MoneyText value={a.max_allowed} currency={a.currency} />
                </TableCell>
                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    <StatusBadge status={a.status} />
                    {a.rejection_reason ? <span className="max-w-40 truncate text-xs text-red-700">{a.rejection_reason}</span> : null}
                    {a.payout_id ? (
                      <Link className="text-xs text-primary hover:underline" href={`${FINANCE_BASE}/payouts/${a.payout_id}`}>
                        {t("payout_short", { id: a.payout_id })}
                      </Link>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">{formatDateTime(a.created_at)}</TableCell>
                <TableCell>
                  <FuelAdvanceActions adv={a} />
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

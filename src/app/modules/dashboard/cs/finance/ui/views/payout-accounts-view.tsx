"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { financeApi } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import { useBanks, useFinanceMutation, useOrgNames, usePayoutAccounts } from "../../lib/hooks";
import {
  ACCOUNT_METHODS,
  ACCOUNT_STATUSES,
  type AccountMethod,
  type AccountStatus,
  type PayoutAccountFilters,
} from "../../lib/types";
import { FINANCE_BASE } from "../components/finance-nav";
import {
  ConfirmDialog,
  Field,
  FilterBar,
  NativeSelect,
  OrgSelect,
  PageHeader,
  Pager,
  QueryState,
  RefreshButton,
  StatusBadge,
  useNotify,
  WarningBox,
} from "../components/shared";

const DEFAULT_FILTERS: PayoutAccountFilters = { page: 1, per_page: 20 };

function AddAccountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const banks = useBanks();
  const [transporterId, setTransporterId] = useState<number | undefined>();
  const [method, setMethod] = useState<AccountMethod>("bank_transfer");
  const [holder, setHolder] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [phone, setPhone] = useState("");

  const reset = () => {
    setTransporterId(undefined);
    setMethod("bank_transfer");
    setHolder("");
    setBankCode("");
    setAccountNumber("");
    setPhone("");
  };

  const create = useFinanceMutation(() =>
    financeApi.createPayoutAccount({
      transporter_id: transporterId as number,
      method,
      account_holder_name: holder.trim(),
      bank_code: method === "bank_transfer" ? bankCode : null,
      account_number: method === "bank_transfer" ? accountNumber.replace(/\s+/g, "") : null,
      phone: method === "bank_transfer" ? null : phone.trim(),
    }),
  );

  const valid =
    !!transporterId &&
    holder.trim().length >= 2 &&
    (method === "bank_transfer" ? !!bankCode && accountNumber.trim().length > 0 : phone.trim().length > 0);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
      title={t("add_account_title")}
      description={t("add_account_desc")}
      confirmLabel={t("add_account")}
      pending={create.isPending}
      confirmDisabled={!valid}
      onConfirm={() =>
        create.mutate(undefined, {
          onSuccess: () => {
            notify.success("toast_account_added");
            reset();
            onOpenChange(false);
          },
          onError: notify.error,
        })
      }
    >
      <WarningBox tone="info">{t("four_eyes_explainer")}</WarningBox>
      <Field label={t("transporter")} htmlFor="acc-transporter">
        <OrgSelect id="acc-transporter" type="transporter" allowAll={false} required value={transporterId} onChange={setTransporterId} />
      </Field>
      <Field label={t("method")} htmlFor="acc-method">
        <NativeSelect id="acc-method" value={method} onChange={(e) => setMethod(e.target.value as AccountMethod)}>
          {ACCOUNT_METHODS.map((m) => (
            <option key={m} value={m}>
              {t(`method_${m}`)}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label={t("account_holder_name")} htmlFor="acc-holder" hint={t("holder_hint")}>
        <Input id="acc-holder" maxLength={255} value={holder} onChange={(e) => setHolder(e.target.value)} />
      </Field>
      {method === "bank_transfer" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t("bank")} htmlFor="acc-bank">
            <NativeSelect id="acc-bank" value={bankCode} onChange={(e) => setBankCode(e.target.value)}>
              <option value="">{t("select_placeholder")}</option>
              {(banks.data ?? []).map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("account_number")} htmlFor="acc-number">
            <Input
              id="acc-number"
              inputMode="numeric"
              autoComplete="off"
              maxLength={34}
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
            />
          </Field>
        </div>
      ) : (
        <Field label={t("phone")} htmlFor="acc-phone" hint={t("phone_hint")}>
          <Input id="acc-phone" inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
      )}
    </ConfirmDialog>
  );
}

export function PayoutAccountsView() {
  const { t } = useTranslation("finance");
  const [filters, setFilters] = useState<PayoutAccountFilters>(DEFAULT_FILTERS);
  const [addOpen, setAddOpen] = useState(false);
  const orgName = useOrgNames("transporter");
  const { data, isLoading, isFetching, error, refetch } = usePayoutAccounts(filters);
  const items = data?.items ?? [];
  const update = (patch: Partial<PayoutAccountFilters>) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("accounts_title")}
        description={t("accounts_desc")}
        actions={
          <>
            <RefreshButton onClick={() => refetch()} busy={isFetching} />
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              {t("add_account")}
            </Button>
          </>
        }
      />
      <FilterBar onReset={() => setFilters(DEFAULT_FILTERS)}>
        <Field label={t("status")} htmlFor="acc-f-status">
          <NativeSelect
            id="acc-f-status"
            value={filters.status ?? ""}
            onChange={(e) => update({ status: (e.target.value || undefined) as AccountStatus | undefined })}
          >
            <option value="">{t("all")}</option>
            {ACCOUNT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status_${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("transporter")} htmlFor="acc-f-transporter">
          <OrgSelect id="acc-f-transporter" type="transporter" value={filters.transporter_id} onChange={(v) => update({ transporter_id: v })} />
        </Field>
        <Field label={t("method")} htmlFor="acc-f-method">
          <NativeSelect
            id="acc-f-method"
            value={filters.method ?? ""}
            onChange={(e) => update({ method: (e.target.value || undefined) as AccountMethod | undefined })}
          >
            <option value="">{t("all")}</option>
            {ACCOUNT_METHODS.map((m) => (
              <option key={m} value={m}>
                {t(`method_${m}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </FilterBar>

      <QueryState isLoading={isLoading} error={error} isEmpty={items.length === 0} onRetry={() => refetch()}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("id")}</TableHead>
              <TableHead>{t("transporter")}</TableHead>
              <TableHead>{t("method")}</TableHead>
              <TableHead>{t("account_holder_name")}</TableHead>
              <TableHead>{t("account_masked")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("created_at")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  <Link className="font-medium text-primary hover:underline" href={`${FINANCE_BASE}/payout-accounts/${a.id}`}>
                    #{a.id}
                  </Link>
                  {a.is_default ? <span className="ml-2 text-xs text-muted-foreground">({t("default")})</span> : null}
                </TableCell>
                <TableCell className="max-w-48 truncate">{orgName(a.organization_id)}</TableCell>
                <TableCell className="text-xs">{t(`method_${a.method}`)}</TableCell>
                <TableCell>{a.account_holder_name}</TableCell>
                <TableCell className="text-xs">
                  {a.bank_name ? <div>{a.bank_name}</div> : null}
                  <span className="font-mono">{a.account_number_masked ?? a.phone_masked ?? "—"}</span>
                </TableCell>
                <TableCell>
                  <StatusBadge status={a.status} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">{formatDateTime(a.created_at)}</TableCell>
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
      <AddAccountDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

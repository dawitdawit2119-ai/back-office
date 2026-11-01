"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { financeApi } from "../../lib/api";
import { formatCents, toCents } from "../../lib/format";
import { useFinanceMutation, useOrgNames } from "../../lib/hooks";
import type { Payable } from "../../lib/types";
import {
  EMPTY_TARGET,
  PayoutTargetFields,
  toPayoutTarget,
  validateTarget,
  type TargetState,
} from "./payout-target-fields";
import { ConfirmDialog, useNotify, WarningBox } from "./shared";

export function CreatePayoutDialog({
  open,
  onOpenChange,
  payables,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Selected APPROVED payables. */
  payables: Payable[];
  onCreated: () => void;
}) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const orgName = useOrgNames("transporter");
  const [target, setTarget] = useState<TargetState>(EMPTY_TARGET);
  const create = useFinanceMutation((ids: number[]) =>
    financeApi.createPayouts({ payable_ids: ids, ...toPayoutTarget(target) }),
  );

  const transporters = Array.from(new Set(payables.map((p) => p.organization_id)));
  const currencies = Array.from(new Set(payables.map((p) => p.currency)));
  const totalCents = payables.reduce((sum, p) => sum + toCents(p.net_amount), 0);
  const targetError = validateTarget(target);

  const close = (o: boolean) => {
    if (!o) setTarget(EMPTY_TARGET);
    onOpenChange(o);
  };

  const submit = () =>
    create.mutate(
      payables.map((p) => p.id),
      {
        onSuccess: (res) => {
          const count = Array.isArray(res?.result) ? res.result.length : 0;
          notify.success("toast_payouts_created", { count });
          setTarget(EMPTY_TARGET);
          onCreated();
        },
        onError: notify.error,
      },
    );

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title={t("create_payout_title")}
      description={t("create_payout_desc")}
      confirmLabel={t("create_payout_confirm", { amount: formatCents(totalCents, currencies[0] ?? "ETB") })}
      pending={create.isPending}
      confirmDisabled={payables.length === 0 || !!targetError}
      onConfirm={submit}
    >
      <div className="rounded-md bg-muted/50 p-3 text-sm">
        <div className="flex justify-between">
          <span>{t("selected_payables")}</span>
          <span className="font-medium">{payables.length}</span>
        </div>
        <div className="flex justify-between">
          <span>{t("transporters")}</span>
          <span className="font-medium">{transporters.length}</span>
        </div>
        <div className="flex justify-between text-base">
          <span>{t("total_net")}</span>
          <span className="font-bold tabular-nums">{formatCents(totalCents, currencies[0] ?? "ETB")}</span>
        </div>
        {transporters.length > 1 ? (
          <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
            {transporters.map((id) => {
              const cents = payables
                .filter((p) => p.organization_id === id)
                .reduce((s, p) => s + toCents(p.net_amount), 0);
              return (
                <li key={id} className="flex justify-between gap-2">
                  <span className="truncate">{orgName(id)}</span>
                  <span className="tabular-nums">{formatCents(cents, currencies[0] ?? "ETB")}</span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      {currencies.length > 1 ? <WarningBox tone="danger">{t("mixed_currency_warning")}</WarningBox> : null}
      <p className="text-xs text-muted-foreground">{t("one_payout_per_transporter")}</p>
      <PayoutTargetFields
        idPrefix="create-payout"
        value={target}
        onChange={setTarget}
        transporterId={transporters.length === 1 ? transporters[0] : undefined}
      />
      {targetError ? <p className="text-xs text-red-600">{t(targetError, { min: 10 })}</p> : null}
    </ConfirmDialog>
  );
}

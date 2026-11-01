"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { financeApi } from "../../lib/api";
import { formatMoney } from "../../lib/format";
import { useFinanceMutation } from "../../lib/hooks";
import type { Payout } from "../../lib/types";
import { ConfirmDialog, Field, Textarea, useNotify, WarningBox } from "./shared";

const REMOTE_PROVIDERS = ["telebirr", "cbe_birr"];

export function isRemoteSubmittable(p: Payout): boolean {
  return p.status === "pending" && REMOTE_PROVIDERS.includes(p.provider);
}

type Action = "submit" | "sent" | "failed" | null;

export function PayoutActions({ payout, compact }: { payout: Payout; compact?: boolean }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const [action, setAction] = useState<Action>(null);
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [confirmNotPaid, setConfirmNotPaid] = useState(false);

  const submit = useFinanceMutation((id: number) => financeApi.submitPayout(id));
  const sent = useFinanceMutation((v: { id: number; ref: string }) => financeApi.markPayoutSent(v.id, v.ref));
  const failed = useFinanceMutation((v: { id: number; reason: string; confirm: boolean }) =>
    financeApi.markPayoutFailed(v.id, v.reason, v.confirm),
  );

  const open = payout.status === "pending" || payout.status === "processing";
  const processing = payout.status === "processing";
  const amount = formatMoney(payout.amount, payout.currency);
  const size = compact ? "sm" : "default";

  const close = () => {
    setAction(null);
    setReference("");
    setReason("");
    setConfirmNotPaid(false);
  };

  if (!open) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {isRemoteSubmittable(payout) ? (
        <Button size={size} variant="outline" onClick={() => setAction("submit")}>
          {t("submit_to_provider")}
        </Button>
      ) : null}
      <Button size={size} onClick={() => setAction("sent")}>
        {t("mark_sent")}
      </Button>
      <Button size={size} variant="outline" className="text-red-700" onClick={() => setAction("failed")}>
        {t("mark_failed")}
      </Button>

      <ConfirmDialog
        open={action === "submit"}
        onOpenChange={(o) => !o && close()}
        title={t("submit_payout_title", { id: payout.id })}
        description={t("submit_payout_desc", { amount, provider: t(`provider_${payout.provider}`, { defaultValue: payout.provider }) })}
        confirmLabel={t("submit_to_provider")}
        pending={submit.isPending}
        onConfirm={() =>
          submit.mutate(payout.id, {
            onSuccess: (res) => {
              notify.success("toast_payout_submitted", { id: payout.id, status: res?.result?.status ?? "" });
              close();
            },
            onError: notify.error,
          })
        }
      />

      <ConfirmDialog
        open={action === "sent"}
        onOpenChange={(o) => !o && close()}
        title={t("mark_sent_title", { id: payout.id })}
        description={t("mark_sent_desc", { amount })}
        confirmLabel={t("mark_sent")}
        pending={sent.isPending}
        confirmDisabled={!reference.trim()}
        onConfirm={() =>
          sent.mutate(
            { id: payout.id, ref: reference.trim() },
            {
              onSuccess: () => {
                notify.success("toast_payout_sent", { id: payout.id });
                close();
              },
              onError: notify.error,
            },
          )
        }
      >
        <Field label={t("provider_reference")} htmlFor={`sent-ref-${payout.id}`} hint={t("provider_reference_hint")}>
          <Input
            id={`sent-ref-${payout.id}`}
            maxLength={255}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={action === "failed"}
        onOpenChange={(o) => !o && close()}
        title={t("mark_failed_title", { id: payout.id })}
        description={t("mark_failed_desc", { amount })}
        confirmLabel={t("mark_failed")}
        destructive
        pending={failed.isPending}
        confirmDisabled={!reason.trim() || (processing && !confirmNotPaid)}
        onConfirm={() =>
          failed.mutate(
            { id: payout.id, reason: reason.trim(), confirm: processing ? confirmNotPaid : false },
            {
              onSuccess: () => {
                notify.success("toast_payout_failed", { id: payout.id });
                close();
              },
              onError: notify.error,
            },
          )
        }
      >
        <Field label={t("reason")} htmlFor={`fail-reason-${payout.id}`}>
          <Textarea id={`fail-reason-${payout.id}`} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        {processing ? (
          <WarningBox tone="danger" title={t("processing_payout_warning_title")}>
            <p>{t("processing_payout_warning", { provider: payout.provider })}</p>
            <div className="mt-3 flex items-start gap-2">
              <Checkbox
                id={`confirm-not-paid-${payout.id}`}
                checked={confirmNotPaid}
                onCheckedChange={(v) => setConfirmNotPaid(v === true)}
              />
              <Label htmlFor={`confirm-not-paid-${payout.id}`} className="text-sm font-medium leading-snug">
                {t("confirm_not_paid_label", { amount })}
              </Label>
            </div>
          </WarningBox>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

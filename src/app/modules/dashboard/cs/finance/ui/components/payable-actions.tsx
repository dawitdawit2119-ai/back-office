"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { financeApi } from "../../lib/api";
import { errorInfo, formatMoney } from "../../lib/format";
import { useFinanceMutation } from "../../lib/hooks";
import type { Payable } from "../../lib/types";
import { ConfirmDialog, Field, Textarea, useNotify, WarningBox } from "./shared";

/** Backend prefixes the hold reason of a claim hold with "Claim " (claims_service.CLAIM_HOLD_REASON_PREFIX). */
export function isClaimHold(p: Pick<Payable, "status" | "hold_reason">): boolean {
  return p.status === "on_hold" && (p.hold_reason ?? "").startsWith("Claim ");
}

type Action = "approve" | "hold" | "release" | "deductions" | null;

export function PayableActions({
  payable,
  compact,
  onClaimConflict,
}: {
  payable: Payable;
  compact?: boolean;
  /** Called when approve fails with 409 PAYABLE_HAS_OPEN_CLAIM. */
  onClaimConflict?: () => void;
}) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const [action, setAction] = useState<Action>(null);
  const [reason, setReason] = useState("");
  const [claimBlocked, setClaimBlocked] = useState(false);

  const approve = useFinanceMutation((id: number) => financeApi.approvePayable(id));
  const hold = useFinanceMutation((v: { id: number; reason: string }) => financeApi.holdPayable(v.id, v.reason));
  const release = useFinanceMutation((id: number) => financeApi.releasePayable(id));
  const deductions = useFinanceMutation((id: number) => financeApi.applyClaimDeductions(id));

  const unpaid = payable.status !== "paid" && payable.payout_id === null;
  const canApprove = payable.status === "pending";
  const canHold = (payable.status === "pending" || payable.status === "approved") && payable.payout_id === null;
  const canRelease = payable.status === "on_hold";
  const claimHold = isClaimHold(payable);
  const size = compact ? "sm" : "default";

  const close = () => {
    setAction(null);
    setReason("");
    setClaimBlocked(false);
  };

  const doApprove = () =>
    approve.mutate(payable.id, {
      onSuccess: () => {
        notify.success("toast_payable_approved", { id: payable.id });
        close();
      },
      onError: (err) => {
        if (errorInfo(err).code === "PAYABLE_HAS_OPEN_CLAIM") {
          setClaimBlocked(true);
          onClaimConflict?.();
        } else notify.error(err);
      },
    });

  const doHold = () =>
    hold.mutate(
      { id: payable.id, reason: reason.trim() },
      {
        onSuccess: () => {
          notify.success("toast_payable_held", { id: payable.id });
          close();
        },
        onError: notify.error,
      },
    );

  const doRelease = () =>
    release.mutate(payable.id, {
      onSuccess: () => {
        notify.success("toast_payable_released", { id: payable.id });
        close();
      },
      onError: notify.error,
    });

  const doDeductions = () =>
    deductions.mutate(payable.id, {
      onSuccess: (res) => {
        const released = res?.result?.status !== "on_hold";
        notify.success(released ? "toast_claim_hold_released" : "toast_claim_deductions_applied", { id: payable.id });
        close();
      },
      onError: notify.error,
    });

  return (
    <div className="flex flex-wrap gap-2">
      {canApprove ? (
        <Button size={size} onClick={() => setAction("approve")}>
          {t("approve")}
        </Button>
      ) : null}
      {canHold ? (
        <Button size={size} variant="outline" onClick={() => setAction("hold")}>
          {t("hold")}
        </Button>
      ) : null}
      {canRelease ? (
        <Button size={size} variant="outline" onClick={() => setAction("release")}>
          {t("release")}
        </Button>
      ) : null}
      {unpaid && (claimHold || !compact) ? (
        <Button size={size} variant={claimHold ? "default" : "ghost"} onClick={() => setAction("deductions")}>
          {t("apply_claim_deductions")}
        </Button>
      ) : null}

      <ConfirmDialog
        open={action === "approve"}
        onOpenChange={(o) => !o && close()}
        title={t("approve_payable_title", { id: payable.id })}
        description={t("approve_payable_desc", { amount: formatMoney(payable.net_amount, payable.currency) })}
        confirmLabel={t("approve")}
        pending={approve.isPending}
        confirmDisabled={claimBlocked}
        onConfirm={doApprove}
      >
        {claimBlocked ? (
          <WarningBox tone="danger" title={t("claim_blocked_title")}>
            {t("err_payable_has_open_claim")}
          </WarningBox>
        ) : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={action === "hold"}
        onOpenChange={(o) => !o && close()}
        title={t("hold_payable_title", { id: payable.id })}
        description={t("hold_payable_desc")}
        confirmLabel={t("hold")}
        destructive
        pending={hold.isPending}
        confirmDisabled={!reason.trim()}
        onConfirm={doHold}
      >
        <Field label={t("reason")} htmlFor={`hold-reason-${payable.id}`}>
          <Textarea
            id={`hold-reason-${payable.id}`}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={action === "release"}
        onOpenChange={(o) => !o && close()}
        title={t("release_payable_title", { id: payable.id })}
        description={t("release_payable_desc")}
        confirmLabel={t("release")}
        pending={release.isPending}
        onConfirm={doRelease}
      >
        {payable.hold_reason ? (
          <p className="text-sm">
            <span className="font-medium">{t("hold_reason")}: </span>
            {payable.hold_reason}
          </p>
        ) : null}
        {claimHold ? <WarningBox>{t("release_claim_hold_warning")}</WarningBox> : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={action === "deductions"}
        onOpenChange={(o) => !o && close()}
        title={t("apply_claim_deductions_title", { id: payable.id })}
        description={t("apply_claim_deductions_desc")}
        confirmLabel={t("apply_claim_deductions")}
        pending={deductions.isPending}
        onConfirm={doDeductions}
      />
    </div>
  );
}

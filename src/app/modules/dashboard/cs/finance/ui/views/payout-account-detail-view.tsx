"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { financeApi } from "../../lib/api";
import { errorInfo, formatDateTime } from "../../lib/format";
import { useCurrentUserId, useFinanceMutation, useOrgNames, usePayoutAccount } from "../../lib/hooks";
import { FINANCE_BASE } from "../components/finance-nav";
import {
  ConfirmDialog,
  DetailGrid,
  ErrorState,
  Field,
  LoadingState,
  PageHeader,
  RefreshButton,
  Section,
  StatusBadge,
  Textarea,
  useNotify,
  WarningBox,
} from "../components/shared";

export function PayoutAccountDetailView({ id }: { id: number }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const orgName = useOrgNames("transporter");
  const me = useCurrentUserId();
  const { data: a, isLoading, isFetching, error, refetch } = usePayoutAccount(id);
  const [reveal, setReveal] = useState(false);
  const [action, setAction] = useState<"verify" | "disable" | null>(null);
  const [text, setText] = useState("");
  const [fourEyes, setFourEyes] = useState(false);

  const verify = useFinanceMutation((note: string) => financeApi.verifyPayoutAccount(id, note));
  const disable = useFinanceMutation((reason: string) => financeApi.disablePayoutAccount(id, reason));

  if (isLoading) return <LoadingState />;
  if (error || !a) return <ErrorState error={error} onRetry={() => refetch()} />;

  const createdByMe = me !== null && a.created_by_user_id === me;
  const close = () => {
    setAction(null);
    setText("");
  };
  const full = a.method === "bank_transfer" ? a.account_number : a.phone;
  const masked = a.method === "bank_transfer" ? a.account_number_masked : a.phone_masked;

  return (
    <div className="space-y-4">
      <Link href={`${FINANCE_BASE}/payout-accounts`} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />
        {t("back_to_accounts")}
      </Link>
      <PageHeader
        title={t("account_title", { id: a.id })}
        description={orgName(a.organization_id)}
        actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}
      />
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={a.status} />
        {a.is_default ? <span className="text-xs text-muted-foreground">{t("default_account")}</span> : null}
      </div>

      {a.status === "pending_verification" ? (
        <WarningBox tone={createdByMe || fourEyes ? "danger" : "info"} title={t("four_eyes_title")}>
          <p>{t("four_eyes_explainer")}</p>
          {createdByMe ? <p className="mt-1 font-medium">{t("four_eyes_you_created")}</p> : null}
          {fourEyes ? <p className="mt-1 font-medium">{t("err_four_eyes_violation")}</p> : null}
        </WarningBox>
      ) : null}
      {a.status === "disabled" ? (
        <WarningBox tone="danger" title={t("account_disabled")}>
          {a.disabled_reason || "—"} ({formatDateTime(a.disabled_at)})
        </WarningBox>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {a.status === "pending_verification" ? (
          <Button onClick={() => setAction("verify")} disabled={createdByMe}>
            <ShieldCheck className="mr-2 h-4 w-4" />
            {t("verify")}
          </Button>
        ) : null}
        {a.status !== "disabled" ? (
          <Button variant="outline" className="text-red-700" onClick={() => setAction("disable")}>
            {t("disable")}
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section
          title={t("account_details")}
          actions={
            <Button variant="ghost" size="sm" onClick={() => setReveal((r) => !r)}>
              {reveal ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
              {reveal ? t("hide_full_number") : t("show_full_number")}
            </Button>
          }
        >
          <DetailGrid
            items={[
              { label: t("method"), value: t(`method_${a.method}`) },
              { label: t("account_holder_name"), value: <span className="font-medium">{a.account_holder_name}</span> },
              { label: t("bank"), value: a.bank_name ? `${a.bank_name} (${a.bank_code})` : "—" },
              {
                label: a.method === "bank_transfer" ? t("account_number") : t("phone"),
                value: <span className="font-mono text-base">{reveal ? (full ?? "—") : (masked ?? "—")}</span>,
              },
            ]}
          />
          <p className="mt-3 text-xs text-muted-foreground">{t("full_number_hint")}</p>
        </Section>
        <Section title={t("audit")}>
          <DetailGrid
            items={[
              { label: t("created_at"), value: formatDateTime(a.created_at) },
              {
                label: t("created_by"),
                value: a.created_by_user_id
                  ? `#${a.created_by_user_id}${a.created_by_role ? ` (${a.created_by_role})` : ""}${createdByMe ? ` — ${t("you")}` : ""}`
                  : "—",
              },
              { label: t("verified_at"), value: formatDateTime(a.verified_at) },
              { label: t("verified_by"), value: a.verified_by_user_id ? `#${a.verified_by_user_id}` : "—" },
              { label: t("verification_note"), value: a.verification_note ?? "—" },
            ]}
          />
        </Section>
      </div>

      <ConfirmDialog
        open={action === "verify"}
        onOpenChange={(o) => !o && close()}
        title={t("verify_account_title", { id: a.id })}
        description={t("verify_account_desc")}
        confirmLabel={t("verify")}
        pending={verify.isPending}
        onConfirm={() =>
          verify.mutate(text.trim(), {
            onSuccess: () => {
              notify.success("toast_account_verified", { id: a.id });
              close();
            },
            onError: (err) => {
              if (errorInfo(err).code === "FOUR_EYES_VIOLATION") {
                setFourEyes(true);
                close();
              }
              notify.error(err);
            },
          })
        }
      >
        <div className="rounded-md bg-muted/50 p-3 text-sm">
          <p>{a.account_holder_name}</p>
          <p>{a.bank_name}</p>
          <p className="font-mono text-base">{full}</p>
        </div>
        <Field label={t("verification_note")} htmlFor="verify-note" hint={t("verification_note_hint")}>
          <Textarea id="verify-note" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={action === "disable"}
        onOpenChange={(o) => !o && close()}
        title={t("disable_account_title", { id: a.id })}
        description={t("disable_account_desc")}
        confirmLabel={t("disable")}
        destructive
        pending={disable.isPending}
        confirmDisabled={!text.trim()}
        onConfirm={() =>
          disable.mutate(text.trim(), {
            onSuccess: () => {
              notify.success("toast_account_disabled", { id: a.id });
              close();
            },
            onError: notify.error,
          })
        }
      >
        <Field label={t("reason")} htmlFor="disable-reason">
          <Textarea id="disable-reason" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      </ConfirmDialog>
    </div>
  );
}

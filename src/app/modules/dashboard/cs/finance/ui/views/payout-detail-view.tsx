"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { formatDateTime } from "../../lib/format";
import { useBankNames, useOrgNames, usePayout } from "../../lib/hooks";
import { FINANCE_BASE } from "../components/finance-nav";
import { isRemoteSubmittable, PayoutActions } from "../components/payout-actions";
import {
  DetailGrid,
  ErrorState,
  LoadingState,
  MoneyText,
  PageHeader,
  RefreshButton,
  Section,
  StatusBadge,
  WarningBox,
} from "../components/shared";

export function PayoutDetailView({ id }: { id: number }) {
  const { t } = useTranslation("finance");
  const orgName = useOrgNames("transporter");
  const bankNames = useBankNames();
  const { data: p, isLoading, isFetching, error, refetch } = usePayout(id);

  if (isLoading) return <LoadingState />;
  if (error || !p) return <ErrorState error={error} onRetry={() => refetch()} />;

  const dest = p.destination ?? {};
  const link = (href: string, label: string) => (
    <Link className="text-primary hover:underline" href={href}>
      {label}
    </Link>
  );

  return (
    <div className="space-y-4">
      <Link href={`${FINANCE_BASE}/payouts`} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />
        {t("back_to_payouts")}
      </Link>
      <PageHeader
        title={t("payout_title", { id: p.id })}
        description={orgName(p.organization_id)}
        actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}
      />
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={p.status} />
        <MoneyText value={p.amount} currency={p.currency} className="text-xl font-bold" />
      </div>

      {p.status === "pending" && p.provider === "bank_file" ? (
        <WarningBox tone="info">{t("bank_file_pending_hint")}</WarningBox>
      ) : null}
      {p.status === "pending" && p.provider === "manual" ? (
        <WarningBox tone="info">{t("manual_pending_hint")}</WarningBox>
      ) : null}
      {p.status === "processing" ? <WarningBox>{t("processing_hint")}</WarningBox> : null}
      {p.status === "failed" && p.failure_reason ? (
        <WarningBox tone="danger" title={t("failure_reason")}>
          {p.failure_reason}
        </WarningBox>
      ) : null}
      {p.destination_override_note ? (
        <WarningBox title={t("destination_override_used")}>{p.destination_override_note}</WarningBox>
      ) : null}

      <PayoutActions payout={p} />
      {isRemoteSubmittable(p) ? <p className="text-xs text-muted-foreground">{t("submit_hint")}</p> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title={t("details")}>
          <DetailGrid
            items={[
              { label: t("purpose"), value: t(`purpose_${p.purpose}`) },
              { label: t("method"), value: t(`method_${p.method}`) },
              { label: t("provider"), value: t(`provider_${p.provider}`, { defaultValue: p.provider }) },
              { label: t("reference"), value: p.reference ?? "—" },
              { label: t("provider_reference"), value: p.provider_reference ?? "—" },
              { label: t("provider_status"), value: p.provider_status ?? "—" },
              {
                label: t("batch_reference"),
                value: p.bank_batch_id
                  ? link(`${FINANCE_BASE}/bank-batches/${p.bank_batch_id}`, p.batch_reference ?? `#${p.bank_batch_id}`)
                  : (p.batch_reference ?? "—"),
              },
              { label: t("submit_attempts"), value: String(p.submit_attempts) },
              { label: t("created_at"), value: formatDateTime(p.created_at) },
              { label: t("processing_since"), value: formatDateTime(p.processing_started_at) },
              { label: t("last_status_check"), value: formatDateTime(p.last_status_check_at) },
              { label: t("sent_at"), value: formatDateTime(p.sent_at) },
              { label: t("failed_at"), value: formatDateTime(p.failed_at) },
            ]}
          />
        </Section>
        <Section title={t("destination_masked")}>
          <DetailGrid
            items={[
              { label: t("account_holder_name"), value: (dest.account_holder_name as string) ?? "—" },
              {
                label: t("bank"),
                value: dest.bank_code ? (bankNames[dest.bank_code as string] ?? (dest.bank_code as string)) : "—",
              },
              { label: t("account_number"), value: (dest.account_number as string) ?? "—" },
              { label: t("phone"), value: (dest.phone as string) ?? "—" },
              {
                label: t("payout_account"),
                value: p.payout_account_id
                  ? link(`${FINANCE_BASE}/payout-accounts/${p.payout_account_id}`, `#${p.payout_account_id}`)
                  : "—",
              },
            ]}
          />
        </Section>
      </div>

      <Section title={t("covers")}>
        {p.fuel_advance_id ? (
          <p className="text-sm">
            {t("fuel_advance")}: #{p.fuel_advance_id} ({link(`${FINANCE_BASE}/fuel-advances`, t("nav_fuel_advances"))})
          </p>
        ) : null}
        {p.covered_payable_ids && p.covered_payable_ids.length > 0 ? (
          <div className="flex flex-wrap gap-2 text-sm">
            <span>{t("payables")}:</span>
            {p.covered_payable_ids.map((pid) => (
              <span key={pid}>{link(`${FINANCE_BASE}/payables/${pid}`, `#${pid}`)}</span>
            ))}
          </div>
        ) : null}
        {!p.fuel_advance_id && !p.covered_payable_ids?.length ? <p className="text-sm text-muted-foreground">—</p> : null}
      </Section>
    </div>
  );
}

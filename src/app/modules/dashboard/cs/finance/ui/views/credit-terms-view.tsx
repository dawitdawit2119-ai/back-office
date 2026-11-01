"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { financeApi } from "../../lib/api";
import { formatMoney, MONEY_PATTERN } from "../../lib/format";
import { useCreditTerms, useFinanceMutation } from "../../lib/hooks";
import { BILLING_CYCLES, type BillingCycle, type CreditTerms } from "../../lib/types";
import { FINANCE_BASE } from "../components/finance-nav";
import {
  ConfirmDialog,
  DetailGrid,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  NativeSelect,
  OrgSelect,
  PageHeader,
  parseId,
  Section,
  Textarea,
  useNotify,
  WarningBox,
} from "../components/shared";

function TermsEditor({ terms }: { terms: CreditTerms }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const [days, setDays] = useState(String(terms.credit_days));
  const [limit, setLimit] = useState(terms.credit_limit === null ? "" : String(terms.credit_limit));
  const [cycle, setCycle] = useState<BillingCycle>(terms.billing_cycle);
  const [notes, setNotes] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const daysNum = Number(days);
  const daysError = !/^\d+$/.test(days) || daysNum > 180 ? t("credit_days_error") : null;
  const limitError = limit.trim() && !MONEY_PATTERN.test(limit.trim()) ? t("invalid_amount") : null;

  const save = useFinanceMutation(() =>
    financeApi.saveCreditTerms(terms.shipper_id, {
      credit_days: daysNum,
      credit_limit: limit.trim() || null,
      billing_cycle: cycle,
      notes: notes.trim() || null,
    }),
  );

  return (
    <Section title={t("edit_credit_terms")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label={t("credit_days")} htmlFor="ct-days" hint={t("credit_days_hint")} error={daysError}>
          <Input id="ct-days" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />
        </Field>
        <Field label={t("credit_limit")} htmlFor="ct-limit" hint={t("credit_limit_hint")} error={limitError}>
          <Input id="ct-limit" inputMode="decimal" placeholder={t("no_limit")} value={limit} onChange={(e) => setLimit(e.target.value)} />
        </Field>
        <Field label={t("billing_cycle")} htmlFor="ct-cycle" hint={t(`cycle_${cycle}_hint`)}>
          <NativeSelect id="ct-cycle" value={cycle} onChange={(e) => setCycle(e.target.value as BillingCycle)}>
            {BILLING_CYCLES.map((c) => (
              <option key={c} value={c}>
                {t(`cycle_${c}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("notes")} htmlFor="ct-notes" hint={t("credit_notes_hint")} className="md:col-span-3">
          <Textarea id="ct-notes" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4">
        <Button onClick={() => setConfirmOpen(true)} disabled={!!daysError || !!limitError}>
          {t("save_credit_terms")}
        </Button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t("save_credit_terms_title", { id: terms.shipper_id })}
        description={t("save_credit_terms_desc", {
          days: daysNum,
          limit: limit.trim() ? formatMoney(limit) : t("no_limit"),
          cycle: t(`cycle_${cycle}`),
        })}
        confirmLabel={t("save")}
        pending={save.isPending}
        onConfirm={() =>
          save.mutate(undefined, {
            onSuccess: () => {
              notify.success("toast_credit_terms_saved");
              setConfirmOpen(false);
            },
            onError: notify.error,
          })
        }
      />
    </Section>
  );
}

export function CreditTermsView() {
  const { t } = useTranslation("finance");
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const shipperId = parseId(params?.get("shipper") ?? "");
  const { data, isLoading, error, refetch } = useCreditTerms(shipperId);

  const select = (id: number | undefined) =>
    router.replace(id ? `${pathname}?shipper=${id}` : pathname, { scroll: false });

  return (
    <div className="space-y-4">
      <PageHeader title={t("credit_terms_title")} description={t("credit_terms_desc")} />
      <div className="max-w-md">
        <Field label={t("shipper")} htmlFor="ct-shipper">
          <OrgSelect id="ct-shipper" type="shipper" allowAll={false} value={shipperId} onChange={select} />
        </Field>
      </div>
      {!shipperId ? (
        <EmptyState message={t("pick_shipper")} />
      ) : isLoading ? (
        <LoadingState />
      ) : error || !data ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <Section
            title={t("current_terms")}
            actions={
              <Button variant="ghost" size="sm" asChild>
                <Link href={`${FINANCE_BASE}/invoices`}>{t("nav_invoices")}</Link>
              </Button>
            }
          >
            <DetailGrid
              items={[
                { label: t("credit_days"), value: String(data.credit_days) },
                { label: t("credit_limit"), value: data.credit_limit === null ? t("no_limit") : formatMoney(data.credit_limit) },
                { label: t("billing_cycle"), value: t(`cycle_${data.billing_cycle}`) },
                { label: t("outstanding"), value: <span className="font-bold">{formatMoney(data.outstanding)}</span> },
                {
                  label: t("available_credit"),
                  value: data.available_credit === null ? t("no_limit") : formatMoney(data.available_credit),
                },
              ]}
            />
            {data.available_credit !== null && Number(data.available_credit) <= 0 ? (
              <div className="mt-3">
                <WarningBox tone="danger">{t("credit_exhausted")}</WarningBox>
              </div>
            ) : null}
          </Section>
          <TermsEditor key={`${data.shipper_id}-${data.credit_days}-${data.credit_limit}-${data.billing_cycle}`} terms={data} />
        </>
      )}
    </div>
  );
}

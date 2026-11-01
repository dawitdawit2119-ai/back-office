"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadInvoicePdf, financeApi } from "../../lib/api";
import { formatDate, formatDateTime, formatMoney } from "../../lib/format";
import { useFinanceMutation, useInvoice, useOrgNames } from "../../lib/hooks";
import { FINANCE_BASE } from "../components/finance-nav";
import {
  ConfirmDialog,
  DetailGrid,
  ErrorState,
  Field,
  LoadingState,
  MoneyText,
  PageHeader,
  RefreshButton,
  Section,
  StatusBadge,
  useNotify,
} from "../components/shared";

export function InvoiceDetailView({ id }: { id: number }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const orgName = useOrgNames("shipper");
  const { data: inv, isLoading, isFetching, error, refetch } = useInvoice(id);
  const [action, setAction] = useState<"issue" | "paid" | null>(null);
  const [reference, setReference] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [downloading, setDownloading] = useState(false);

  const issue = useFinanceMutation(() => financeApi.issueInvoice(id));
  const markPaid = useFinanceMutation(() =>
    financeApi.markInvoicePaid(id, reference.trim(), paidAt ? new Date(paidAt).toISOString() : null),
  );

  if (isLoading) return <LoadingState />;
  if (error || !inv) return <ErrorState error={error} onRetry={() => refetch()} />;

  const close = () => {
    setAction(null);
    setReference("");
    setPaidAt("");
  };
  const amount = formatMoney(inv.amount, inv.currency);

  const download = async () => {
    setDownloading(true);
    try {
      await downloadInvoicePdf(inv.id, inv.invoice_number);
    } catch (err) {
      notify.error(err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Link href={`${FINANCE_BASE}/invoices`} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />
        {t("back_to_invoices")}
      </Link>
      <PageHeader
        title={inv.invoice_number ?? t("draft_invoice", { id: inv.id })}
        description={orgName(inv.organization_id)}
        actions={
          <>
            <RefreshButton onClick={() => refetch()} busy={isFetching} />
            <Button size="sm" variant="outline" onClick={download} disabled={downloading}>
              {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
              {t("download_pdf")}
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={inv.status} />
        <MoneyText value={inv.amount} currency={inv.currency} className="text-xl font-bold" />
      </div>
      <div className="flex flex-wrap gap-2">
        {inv.status === "draft" ? <Button onClick={() => setAction("issue")}>{t("issue_invoice")}</Button> : null}
        {inv.status === "issued" || inv.status === "overdue" ? (
          <Button onClick={() => setAction("paid")}>{t("mark_paid")}</Button>
        ) : null}
        <Button variant="ghost" asChild>
          <Link href={`${FINANCE_BASE}/credit-terms?shipper=${inv.organization_id}`}>{t("view_credit_terms")}</Link>
        </Button>
      </div>

      <Section title={t("details")}>
        <DetailGrid
          items={[
            { label: t("billing_cycle"), value: t(`cycle_${inv.billing_cycle}`) },
            { label: t("ship_id"), value: inv.ship_id ? `#${inv.ship_id}` : "—" },
            { label: t("period"), value: inv.period_start ? `${formatDate(inv.period_start)} – ${formatDate(inv.period_end)}` : "—" },
            { label: t("credit_days"), value: String(inv.credit_days) },
            { label: t("issued_at"), value: formatDateTime(inv.issued_at) },
            { label: t("due_date"), value: formatDate(inv.due_date) },
            { label: t("paid_at"), value: formatDateTime(inv.paid_at) },
            { label: t("payment_reference"), value: inv.reference ?? "—" },
            { label: t("created_at"), value: formatDateTime(inv.created_at) },
          ]}
        />
      </Section>

      <Section title={t("invoice_lines")}>
        {inv.lines.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("no_lines")}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("line_type")}</TableHead>
                <TableHead>{t("description")}</TableHead>
                <TableHead>{t("ship_item")}</TableHead>
                <TableHead className="text-right">{t("amount")}</TableHead>
                <TableHead className="text-right">{t("vat")}</TableHead>
                <TableHead className="text-right">{t("total")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inv.lines.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="text-xs">{t(`line_${l.line_type}`)}</TableCell>
                  <TableCell>{l.description}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {t("ship_short", { id: l.ship_id })}
                    {l.ship_item_id ? ` / ${t("item_short", { id: l.ship_item_id })}` : ""}
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={l.amount} currency={inv.currency} />
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={l.vat} currency={inv.currency} />
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={l.total} currency={inv.currency} className="font-medium" />
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={3} className="text-right font-medium">
                  {t("totals")}
                </TableCell>
                <TableCell className="text-right">
                  <MoneyText value={inv.subtotal} currency={inv.currency} />
                </TableCell>
                <TableCell className="text-right">
                  <MoneyText value={inv.vat} currency={inv.currency} />
                </TableCell>
                <TableCell className="text-right">
                  <MoneyText value={inv.amount} currency={inv.currency} className="font-bold" />
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        )}
      </Section>

      <ConfirmDialog
        open={action === "issue"}
        onOpenChange={(o) => !o && close()}
        title={t("issue_invoice_title")}
        description={t("issue_invoice_desc", { amount, days: inv.credit_days })}
        confirmLabel={t("issue_invoice")}
        pending={issue.isPending}
        onConfirm={() =>
          issue.mutate(undefined, {
            onSuccess: () => {
              notify.success("toast_invoice_issued");
              close();
            },
            onError: notify.error,
          })
        }
      />

      <ConfirmDialog
        open={action === "paid"}
        onOpenChange={(o) => !o && close()}
        title={t("mark_paid_title", { number: inv.invoice_number ?? inv.id })}
        description={t("mark_paid_desc", { amount })}
        confirmLabel={t("mark_paid")}
        pending={markPaid.isPending}
        confirmDisabled={!reference.trim()}
        onConfirm={() =>
          markPaid.mutate(undefined, {
            onSuccess: () => {
              notify.success("toast_invoice_paid");
              close();
            },
            onError: notify.error,
          })
        }
      >
        <Field label={t("payment_reference")} htmlFor="inv-ref" hint={t("payment_reference_hint")}>
          <Input id="inv-ref" maxLength={255} value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label={t("paid_at_optional")} htmlFor="inv-paid-at" hint={t("paid_at_hint")}>
          <Input id="inv-paid-at" type="datetime-local" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
        </Field>
      </ConfirmDialog>
    </div>
  );
}

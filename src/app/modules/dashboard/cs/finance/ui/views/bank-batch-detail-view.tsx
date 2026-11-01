"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadBankBatchFile, financeApi, type BankFileDownload } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import { useBankBatch, useFinanceMutation, useOrgNames, usePayouts } from "../../lib/hooks";
import type { BankBatch } from "../../lib/types";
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
  WarningBox,
} from "../components/shared";

function DownloadPanel({ batch, onDownloaded }: { batch: BankBatch; onDownloaded: () => void }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [last, setLast] = useState<BankFileDownload | null>(null);

  const run = async () => {
    setConfirmOpen(false);
    setBusy(true);
    try {
      const result = await downloadBankBatchFile(batch.id, batch.batch_reference);
      setLast(result);
      onDownloaded();
    } catch (err) {
      notify.error(err);
    } finally {
      setBusy(false);
    }
  };

  const start = () => (batch.download_count > 0 ? setConfirmOpen(true) : run());
  const repeated = (last?.downloadCount ?? 0) > 1;
  const shaMismatch = !!last?.sha256 && last.sha256 !== batch.file_sha256;

  return (
    <Section title={t("bank_file")}>
      <div className="space-y-3">
        {batch.download_count > 0 && !last ? (
          <WarningBox tone={batch.download_count > 1 ? "danger" : "warning"}>
            {t("already_downloaded", { count: batch.download_count, time: formatDateTime(batch.last_downloaded_at) })}
          </WarningBox>
        ) : null}
        <Button onClick={start} disabled={busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          {t("download_file")}
        </Button>
        <p className="text-xs text-muted-foreground">{t("bank_file_confidential")}</p>

        {last ? (
          <div className="space-y-3">
            {repeated ? (
              <div
                role="alert"
                className="rounded-md border-2 border-red-600 bg-red-600 p-4 text-white shadow"
              >
                <p className="text-lg font-bold">{t("duplicate_download_title", { count: last.downloadCount ?? 0 })}</p>
                <p className="mt-1 text-sm">{t("duplicate_download_body")}</p>
              </div>
            ) : (
              <WarningBox tone="info">{t("first_download_ok", { file: last.fileName })}</WarningBox>
            )}
            <DetailGrid
              items={[
                { label: t("file_name"), value: last.fileName },
                {
                  label: t("download_count"),
                  value: (
                    <span className={repeated ? "font-bold text-red-700" : ""}>{last.downloadCount ?? t("unknown")}</span>
                  ),
                },
                {
                  label: t("x_batch_sha256"),
                  value: <code className="break-all text-xs">{last.sha256 ?? t("header_not_exposed")}</code>,
                },
              ]}
            />
            {shaMismatch ? <WarningBox tone="danger">{t("sha_mismatch")}</WarningBox> : null}
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t("redownload_title")}
        description={t("redownload_desc", { count: batch.download_count })}
        confirmLabel={t("download_anyway")}
        destructive
        onConfirm={run}
      />
    </Section>
  );
}

export function BankBatchDetailView({ id }: { id: number }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const orgName = useOrgNames("transporter");
  const { data: batch, isLoading, isFetching, error, refetch } = useBankBatch(id);
  const payouts = usePayouts(
    { page: 1, per_page: 100, batch_reference: batch?.batch_reference },
    !!batch?.batch_reference,
  );
  const [sentOpen, setSentOpen] = useState(false);
  const [reference, setReference] = useState("");
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const markSent = useFinanceMutation((v: { ref: string; exclude: number[] }) =>
    financeApi.markBankBatchSent(id, v.ref, v.exclude),
  );

  if (isLoading) return <LoadingState />;
  if (error || !batch) return <ErrorState error={error} onRetry={() => refetch()} />;

  const rows = payouts.data?.items ?? [];
  const processing = rows.filter((p) => p.status === "processing");
  const toggle = (pid: number, on: boolean) =>
    setExcluded((prev) => {
      const next = new Set(prev);
      if (on) next.add(pid);
      else next.delete(pid);
      return next;
    });

  return (
    <div className="space-y-4">
      <Link href={`${FINANCE_BASE}/bank-batches`} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />
        {t("back_to_bank_batches")}
      </Link>
      <PageHeader
        title={batch.batch_reference}
        description={t("bank_batch_detail_desc")}
        actions={
          <>
            <RefreshButton onClick={() => refetch()} busy={isFetching} />
            <Button size="sm" onClick={() => setSentOpen(true)} disabled={processing.length === 0}>
              {t("mark_batch_sent")}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title={t("details")}>
          <DetailGrid
            items={[
              { label: t("total_amount"), value: <MoneyText value={batch.total_amount} currency={batch.currency} className="font-bold" /> },
              { label: t("payout_count"), value: String(batch.payout_count) },
              { label: t("file_format"), value: t(`format_${batch.file_format}`) },
              { label: t("debit_bank"), value: batch.debit_bank ?? "—" },
              { label: t("generated_at"), value: formatDateTime(batch.generated_at) },
              { label: t("generated_by"), value: batch.generated_by_user_id ? `#${batch.generated_by_user_id}` : "—" },
              { label: t("download_count"), value: String(batch.download_count) },
              { label: t("last_downloaded_at"), value: formatDateTime(batch.last_downloaded_at) },
              { label: t("file_sha256"), value: <code className="break-all text-xs">{batch.file_sha256}</code> },
            ]}
          />
        </Section>
        <DownloadPanel batch={batch} onDownloaded={() => refetch()} />
      </div>

      <Section title={t("payouts_in_batch")}>
        {payouts.isLoading ? (
          <LoadingState />
        ) : payouts.error ? (
          <ErrorState error={payouts.error} onRetry={() => payouts.refetch()} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("id")}</TableHead>
                <TableHead>{t("transporter")}</TableHead>
                <TableHead>{t("destination_masked")}</TableHead>
                <TableHead className="text-right">{t("amount")}</TableHead>
                <TableHead>{t("status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <Link className="text-primary hover:underline" href={`${FINANCE_BASE}/payouts/${p.id}`}>
                      #{p.id}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-48 truncate">{orgName(p.organization_id)}</TableCell>
                  <TableCell className="text-xs">
                    {String(p.destination?.account_holder_name ?? "")} {String(p.destination?.account_number ?? "")}
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={p.amount} currency={p.currency} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <ConfirmDialog
        open={sentOpen}
        onOpenChange={(o) => {
          setSentOpen(o);
          if (!o) {
            setReference("");
            setExcluded(new Set());
          }
        }}
        title={t("mark_batch_sent_title", { ref: batch.batch_reference })}
        description={t("mark_batch_sent_desc")}
        confirmLabel={t("mark_sent_count", { count: processing.length - excluded.size })}
        pending={markSent.isPending}
        confirmDisabled={!reference.trim() || processing.length - excluded.size <= 0}
        onConfirm={() =>
          markSent.mutate(
            { ref: reference.trim(), exclude: Array.from(excluded) },
            {
              onSuccess: (res) => {
                notify.success("toast_batch_sent", { count: res?.result?.payout_ids?.length ?? 0 });
                setSentOpen(false);
                setReference("");
                setExcluded(new Set());
              },
              onError: notify.error,
            },
          )
        }
      >
        <Field label={t("bank_reference")} htmlFor="batch-bank-ref">
          <Input id="batch-bank-ref" maxLength={255} value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <div className="space-y-2">
          <p className="text-sm font-medium">{t("exclude_rejected")}</p>
          <p className="text-xs text-muted-foreground">{t("exclude_rejected_hint")}</p>
          <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2">
            {processing.map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <Checkbox checked={excluded.has(p.id)} onCheckedChange={(v) => toggle(p.id, v === true)} />
                <span>#{p.id}</span>
                <span className="truncate text-muted-foreground">{orgName(p.organization_id)}</span>
                <MoneyText value={p.amount} currency={p.currency} className="ml-auto" />
              </label>
            ))}
          </div>
          {excluded.size > 0 ? <WarningBox>{t("excluded_rows_followup", { count: excluded.size })}</WarningBox> : null}
        </div>
      </ConfirmDialog>
    </div>
  );
}

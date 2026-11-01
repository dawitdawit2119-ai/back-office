"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { financeApi } from "../../lib/api";
import { formatCents, formatDateTime, toCents } from "../../lib/format";
import { useBankBatches, useFinanceMutation, useOrgNames, usePayouts } from "../../lib/hooks";
import { BANK_BATCH_FORMATS, type BankBatchFormat } from "../../lib/types";
import { FINANCE_BASE } from "../components/finance-nav";
import {
  ConfirmDialog,
  Field,
  LoadingState,
  MoneyText,
  NativeSelect,
  PageHeader,
  Pager,
  QueryState,
  RefreshButton,
  useNotify,
  WarningBox,
} from "../components/shared";

function CreateBatchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const router = useRouter();
  const orgName = useOrgNames("transporter");
  const [mode, setMode] = useState<"all" | "selected">("all");
  const [format, setFormat] = useState<BankBatchFormat | "">("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const pending = usePayouts({ page: 1, per_page: 100, status: "pending" });
  const candidates = (pending.data?.items ?? []).filter(
    (p) => p.provider === "bank_file" && p.method === "bank_transfer" && p.bank_batch_id === null,
  );
  const chosen = mode === "all" ? candidates : candidates.filter((p) => selected.has(p.id));
  const totalCents = chosen.reduce((s, p) => s + toCents(p.amount), 0);

  const create = useFinanceMutation(() =>
    financeApi.createBankBatch(mode === "selected" ? Array.from(selected) : null, format || null),
  );

  const toggle = (id: number, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const submit = () =>
    create.mutate(undefined, {
      onSuccess: (res) => {
        const result = res?.result;
        if (result?.failed_payout_ids?.length) {
          notify.error(new Error(t("batch_failed_payouts", { ids: result.failed_payout_ids.join(", ") })));
        }
        notify.success("toast_batch_created", { ref: result?.batch.batch_reference ?? "" });
        onOpenChange(false);
        setSelected(new Set());
        if (result?.batch.id) router.push(`${FINANCE_BASE}/bank-batches/${result.batch.id}`);
      },
      onError: notify.error,
    });

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("create_batch_title")}
      description={t("create_batch_desc")}
      confirmLabel={t("create_batch")}
      pending={create.isPending}
      confirmDisabled={mode === "selected" && selected.size === 0}
      onConfirm={submit}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t("batch_payouts")} htmlFor="batch-mode">
          <NativeSelect id="batch-mode" value={mode} onChange={(e) => setMode(e.target.value as "all" | "selected")}>
            <option value="all">{t("batch_all_pending")}</option>
            <option value="selected">{t("batch_selected_only")}</option>
          </NativeSelect>
        </Field>
        <Field label={t("file_format")} htmlFor="batch-format">
          <NativeSelect id="batch-format" value={format} onChange={(e) => setFormat(e.target.value as BankBatchFormat | "")}>
            <option value="">{t("format_default")}</option>
            {BANK_BATCH_FORMATS.map((f) => (
              <option key={f} value={f}>
                {t(`format_${f}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      {pending.isLoading ? (
        <LoadingState />
      ) : candidates.length === 0 ? (
        <WarningBox tone="info">{t("no_bank_file_payouts")}</WarningBox>
      ) : (
        <div className="max-h-64 overflow-y-auto rounded-md border">
          <Table>
            <TableBody>
              {candidates.map((p) => (
                <TableRow key={p.id}>
                  {mode === "selected" ? (
                    <TableCell className="w-8">
                      <Checkbox
                        aria-label={t("select_payout", { id: p.id })}
                        checked={selected.has(p.id)}
                        onCheckedChange={(v) => toggle(p.id, v === true)}
                      />
                    </TableCell>
                  ) : null}
                  <TableCell className="text-xs">#{p.id}</TableCell>
                  <TableCell className="max-w-40 truncate text-xs">{orgName(p.organization_id)}</TableCell>
                  <TableCell className="text-right text-xs">
                    <MoneyText value={p.amount} currency={p.currency} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <div className="flex justify-between rounded-md bg-muted/50 p-3 text-sm">
        <span>{t("batch_preview", { count: chosen.length })}</span>
        <span className="font-bold tabular-nums">{formatCents(totalCents)}</span>
      </div>
      <p className="text-xs text-muted-foreground">{t("batch_moves_to_processing")}</p>
    </ConfirmDialog>
  );
}

export function BankBatchesView() {
  const { t } = useTranslation("finance");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const { data, isLoading, isFetching, error, refetch } = useBankBatches(page);
  const items = data?.items ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("bank_batches_title")}
        description={t("bank_batches_desc")}
        actions={
          <>
            <RefreshButton onClick={() => refetch()} busy={isFetching} />
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <FilePlus2 className="mr-2 h-4 w-4" />
              {t("create_batch")}
            </Button>
          </>
        }
      />
      <QueryState isLoading={isLoading} error={error} isEmpty={items.length === 0} onRetry={() => refetch()}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("batch_reference")}</TableHead>
              <TableHead>{t("file_format")}</TableHead>
              <TableHead className="text-right">{t("payout_count")}</TableHead>
              <TableHead className="text-right">{t("total_amount")}</TableHead>
              <TableHead>{t("generated_at")}</TableHead>
              <TableHead>{t("downloads")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((b) => (
              <TableRow key={b.id}>
                <TableCell>
                  <Link className="font-medium text-primary hover:underline" href={`${FINANCE_BASE}/bank-batches/${b.id}`}>
                    {b.batch_reference}
                  </Link>
                </TableCell>
                <TableCell className="text-xs">{t(`format_${b.file_format}`)}</TableCell>
                <TableCell className="text-right">{b.payout_count}</TableCell>
                <TableCell className="text-right">
                  <MoneyText value={b.total_amount} currency={b.currency} className="font-medium" />
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">{formatDateTime(b.generated_at)}</TableCell>
                <TableCell>
                  <span className={b.download_count > 1 ? "font-bold text-red-700" : ""}>{b.download_count}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager page={data?.page ?? page} pages={data?.pages ?? 1} total={data?.total ?? 0} busy={isFetching} onPage={setPage} />
      </QueryState>
      <CreateBatchDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

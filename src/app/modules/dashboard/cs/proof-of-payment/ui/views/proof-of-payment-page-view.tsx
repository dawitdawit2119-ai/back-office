"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  Download,
  FileText,
  History,
  Loader2,
  Receipt,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/api";
import type { PopSearchDocument } from "../../server/types";
import {
  getShipItemCsDocuments,
  searchPopDocuments,
  getPopDocument,
  getPopDocumentHistory,
  getPopPaymentSummary,
  getPopRequiredCheck,
  getPopStatusSummary,
  exportPopDocuments,
} from "../../server/queries";

const PAGE_SIZE = 20;
const DOC_TYPE_POP = "PROOF_OF_PAYMENT";

function normalizeStatus(status: string): string {
  return String(status || "").toUpperCase();
}

function statusBadgeClass(status: string): string {
  const s = normalizeStatus(status);
  if (s === "APPROVED")
    return "bg-green-50 text-green-800 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-800";
  if (s === "REJECTED")
    return "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800";
  if (s === "PENDING")
    return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800";
  return "bg-muted text-muted-foreground border-border";
}

export const ProofOfPaymentPageView: React.FC = () => {
  const { t } = useTranslation();
  const [shipItemIdInput, setShipItemIdInput] = useState("");
  const [appliedShipItemId, setAppliedShipItemId] = useState<number | null>(
    null,
  );
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [containerIdInput, setContainerIdInput] = useState("");
  const [offset, setOffset] = useState(0);
  const [allDocuments, setAllDocuments] = useState<PopSearchDocument[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [exportFormat, setExportFormat] = useState<"csv" | "json">("csv");

  const [statusSummary, setStatusSummary] = useState<Awaited<
    ReturnType<typeof getPopStatusSummary>
  > | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [requiredCheck, setRequiredCheck] = useState<Awaited<
    ReturnType<typeof getPopRequiredCheck>
  > | null>(null);
  const [requiredLoading, setRequiredLoading] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<PopSearchDocument | null>(null);
  const [detail, setDetail] = useState<Awaited<
    ReturnType<typeof getPopDocument>
  > | null>(null);
  const [history, setHistory] = useState<Awaited<
    ReturnType<typeof getPopDocumentHistory>
  > | null>(null);
  const [paymentSummary, setPaymentSummary] = useState<Awaited<
    ReturnType<typeof getPopPaymentSummary>
  > | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadForShipItem = useCallback(
    async (
      shipItemId: number,
      options?: { status?: string; resetOffset?: boolean },
    ) => {
      setLoading(true);
      try {
        const status = options?.status ?? statusFilter;
        const list = await getShipItemCsDocuments(shipItemId, {
          document_type: DOC_TYPE_POP,
          status: status || undefined,
          container_id: containerIdInput.trim()
            ? Number(containerIdInput.trim())
            : undefined,
        });
        setAllDocuments(list);
        setAppliedShipItemId(shipItemId);
        if (options?.resetOffset !== false) {
          setOffset(0);
        }
      } catch (e: unknown) {
        const msg =
          e instanceof Error ? e.message : t("pop_load_documents_failed");
        toast.error(msg);
        setAllDocuments([]);
        setAppliedShipItemId(null);
      } finally {
        setLoading(false);
      }
    },
    [containerIdInput, statusFilter, t],
  );

  const handleLoadDocumentsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = Number(shipItemIdInput.trim());
    if (!Number.isFinite(id) || id <= 0) {
      toast.error(t("pop_invalid_ship_item_id"));
      return;
    }
    void loadForShipItem(id, { resetOffset: true });
  };

  const loadStatusSummary = async () => {
    const id = Number(shipItemIdInput.trim());
    if (!Number.isFinite(id) || id <= 0) {
      toast.error(t("pop_invalid_ship_item_id"));
      return;
    }
    setSummaryLoading(true);
    setStatusSummary(null);
    try {
      const s = await getPopStatusSummary(id);
      setStatusSummary(s);
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : t("pop_summary_failed");
      toast.error(msg);
    } finally {
      setSummaryLoading(false);
    }
  };

  const loadRequiredCheck = async () => {
    const id = Number(shipItemIdInput.trim());
    if (!Number.isFinite(id) || id <= 0) {
      toast.error(t("pop_invalid_ship_item_id"));
      return;
    }
    setRequiredLoading(true);
    setRequiredCheck(null);
    try {
      const data = await getPopRequiredCheck(id, {
        document_types: [DOC_TYPE_POP],
        allowed_statuses: ["APPROVED"],
      });
      setRequiredCheck(data);
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : t("pop_required_check_failed");
      toast.error(msg);
    } finally {
      setRequiredLoading(false);
    }
  };

  const handleCrossShipSearch = async () => {
    const term = searchTerm.trim();
    if (!term) {
      toast.error(t("pop_search_required"));
      return;
    }
    setLoading(true);
    try {
      const response = await searchPopDocuments({
        search_term: term,
        document_type: DOC_TYPE_POP,
        status: statusFilter || undefined,
        limit: 100,
        offset: 0,
      });
      setAllDocuments(response.documents ?? []);
      setAppliedShipItemId(null);
      setOffset(0);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : t("pop_search_failed");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const { blob, filename } = await exportPopDocuments({
        document_type: DOC_TYPE_POP,
        status: statusFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        format: exportFormat,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t("pop_export_started"));
    } catch (e: unknown) {
      // Fallback for backends without /ship-item/documents/export (404)
      if (e instanceof ApiError && e.status === 404) {
        if (allDocuments.length === 0) {
          toast.error(t("pop_export_load_first"));
          setExporting(false);
          return;
        }

        const from = dateFrom || "0000-01-01";
        const to = dateTo || "9999-12-31";
        const exportRows = allDocuments
          .filter((d) => {
            const day = (d.upload_date || "").slice(0, 10);
            return day >= from && day <= to;
          })
          .map((d) => ({
            id: d.id,
            ship_item_id: d.ship_item_id,
            document_type: d.document_type,
            status: normalizeStatus(d.status),
            file_name: d.file_name,
            upload_date: d.upload_date,
            uploader: d.uploader,
          }));

        if (exportFormat === "json") {
          const json = JSON.stringify(
            {
              documents: exportRows,
              export_date: new Date().toISOString(),
              total_records: exportRows.length,
            },
            null,
            2,
          );
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "documents_export.json";
          a.click();
          URL.revokeObjectURL(url);
        } else {
          const header = "id,ship_item_id,document_type,status,file_name,upload_date,uploader";
          const lines = exportRows.map((r) =>
            [
              r.id,
              r.ship_item_id,
              r.document_type,
              r.status,
              `"${String(r.file_name).replace(/"/g, '""')}"`,
              r.upload_date,
              `"${String(r.uploader).replace(/"/g, '""')}"`,
            ].join(","),
          );
          const csv = [header, ...lines].join("\n");
          const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "documents_export.csv";
          a.click();
          URL.revokeObjectURL(url);
        }

        toast.success(t("pop_export_started"));
        setExporting(false);
        return;
      }
      const msg =
        e instanceof Error ? e.message : t("pop_export_failed");
      toast.error(msg);
    } finally {
      setExporting(false);
    }
  };

  const openDetail = async (doc: PopSearchDocument) => {
    setSelected(doc);
    setDetailOpen(true);
    setDetail(null);
    setHistory(null);
    setPaymentSummary(null);
    setDetailLoading(true);
    try {
      const [d, h, p] = await Promise.all([
        getPopDocument(doc.ship_item_id, doc.id),
        getPopDocumentHistory(doc.ship_item_id, doc.id).catch(() => ({
          document_id: doc.id,
          history: [],
        })),
        getPopPaymentSummary(doc.ship_item_id).catch(() => null),
      ]);
      setDetail(d);
      setHistory(h);
      setPaymentSummary(p);
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : t("pop_detail_failed");
      toast.error(msg);
    } finally {
      setDetailLoading(false);
    }
  };

  const total = allDocuments.length;
  const rows = allDocuments.slice(offset, offset + PAGE_SIZE);
  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasCrossShipMode = appliedShipItemId == null && allDocuments.length > 0;
  const timelineEvents = useMemo(
    () => (paymentSummary?.payment_timeline ?? []) as Array<Record<string, unknown>>,
    [paymentSummary],
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full">
      <aside className="w-80 shrink-0 border-r border-border bg-muted/30 p-4 flex flex-col gap-6 overflow-y-auto">
        <div>
          <div className="flex items-center gap-2 text-brand-primary mb-1">
            <Receipt className="h-5 w-5" />
            <h2 className="text-sm font-semibold tracking-tight">
              {t("proof_of_payment")}
            </h2>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t("pop_sidebar_blurb")}
          </p>
        </div>

        <form onSubmit={handleLoadDocumentsSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="pop-ship-item-id" className="text-xs">
              {t("pop_ship_item_id")}
            </Label>
            <Input
              id="pop-ship-item-id"
              value={shipItemIdInput}
              onChange={(e) => setShipItemIdInput(e.target.value)}
              placeholder={t("pop_ship_item_id_placeholder")}
              className="h-9 text-sm font-mono"
              inputMode="numeric"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pop-container-id" className="text-xs">
              {t("pop_container_id")}
            </Label>
            <Input
              id="pop-container-id"
              value={containerIdInput}
              onChange={(e) => setContainerIdInput(e.target.value)}
              placeholder={t("pop_container_id_placeholder")}
              className="h-9 text-sm font-mono"
              inputMode="numeric"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t("status")}</Label>
            <Select
              value={statusFilter || "all"}
              onValueChange={(v) => {
                const next = v === "all" ? "" : v;
                setStatusFilter(next);
                if (appliedShipItemId != null) {
                  void loadForShipItem(appliedShipItemId, {
                    status: next,
                    resetOffset: true,
                  });
                }
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder={t("all_statuses")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("all_statuses")}</SelectItem>
                <SelectItem value="pending">{t("pending")}</SelectItem>
                <SelectItem value="approved">{t("pop_approved")}</SelectItem>
                <SelectItem value="in_active">{t("pop_rejected")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            type="submit"
            className="w-full h-9"
            size="sm"
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Search className="h-4 w-4 mr-2" />
            )}
            {t("pop_load_documents")}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-9 text-xs"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
          <Select
            value={exportFormat}
            onValueChange={(v) => setExportFormat(v as "csv" | "json")}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="csv">CSV</SelectItem>
              <SelectItem value="json">JSON</SelectItem>
            </SelectContent>
          </Select>
        </form>

        <div className="space-y-2">
          <Label htmlFor="pop-search-term" className="text-xs">
            {t("pop_search_label")}
          </Label>
          <Input
            id="pop-search-term"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t("pop_search_placeholder")}
            className="h-9 text-sm"
          />
          <Button
            type="button"
            variant="outline"
            className="w-full h-9"
            size="sm"
            onClick={() => void handleCrossShipSearch()}
            disabled={loading}
          >
            <Search className="h-4 w-4 mr-2" />
            {t("pop_search_across_ship_items")}
          </Button>
        </div>

        <div className="space-y-2">
          <Button
            type="button"
            variant="outline"
            className="w-full h-9"
            size="sm"
            onClick={() => void handleExportCsv()}
            disabled={exporting}
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            {t("pop_export_csv")}
          </Button>
          <p className="text-[11px] text-muted-foreground px-0.5">
            {t("pop_export_hint")}
          </p>
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <FileText className="h-4 w-4 text-muted-foreground" />
            {t("pop_ship_item_summary")}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {t("pop_summary_uses_same_id")}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="w-full h-9"
            size="sm"
            onClick={() => void loadStatusSummary()}
            disabled={summaryLoading}
          >
            {summaryLoading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            {t("pop_load_summary")}
          </Button>
          {statusSummary && (
            <div className="rounded-lg border bg-background p-3 text-xs space-y-2">
              <p className="font-mono text-muted-foreground">
                #{statusSummary.ship_item_id}
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(statusSummary.status_counts || {}).map(
                  ([st, n]) => (
                    <Badge
                      key={st}
                      variant="outline"
                      className={cn("text-[10px]", statusBadgeClass(st))}
                    >
                      {st}: {n}
                    </Badge>
                  ),
                )}
              </div>
              <p className="text-muted-foreground">
                {t("total")}: {statusSummary.total_documents}
              </p>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="w-full h-9"
            size="sm"
            onClick={() => void loadRequiredCheck()}
            disabled={requiredLoading}
          >
            {requiredLoading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : null}
            {t("pop_required_check")}
          </Button>
          {requiredCheck && (
            <div className="rounded-lg border bg-background p-3 text-xs space-y-2">
              <p>
                {t("pop_required_result")}:{" "}
                <span className={cn(requiredCheck.has_required_documents ? "text-green-600" : "text-red-600")}>
                  {requiredCheck.has_required_documents ? t("pop_yes") : t("pop_no")}
                </span>
              </p>
              {requiredCheck.missing_document_types.length > 0 && (
                <p className="text-muted-foreground">
                  {t("pop_missing_types")}: {requiredCheck.missing_document_types.join(", ")}
                </p>
              )}
            </div>
          )}
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col p-6 gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {t("proof_of_payment")}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {t("pop_page_description")}
            </p>
          </div>
          {appliedShipItemId != null ? (
            <p className="text-sm text-muted-foreground font-mono">
              {t("pop_results_ship_item", { id: appliedShipItemId })}
            </p>
          ) : hasCrossShipMode ? (
            <p className="text-sm text-muted-foreground">
              {t("pop_results_for", { term: searchTerm })}
            </p>
          ) : null}
        </div>

        <div className="rounded-lg border bg-card overflow-hidden flex-1 min-h-[320px] flex flex-col">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="p-3 font-medium">{t("pop_col_document")}</th>
                  <th className="p-3 font-medium">{t("pop_col_ship_item")}</th>
                  <th className="p-3 font-medium">{t("pop_col_customer")}</th>
                  <th className="p-3 font-medium">{t("status")}</th>
                  <th className="p-3 font-medium">{t("date")}</th>
                  <th className="p-3 font-medium w-24">{t("actions")}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-12 text-center">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto text-brand-primary/60" />
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-12 text-center text-muted-foreground"
                    >
                      {appliedShipItemId != null || hasCrossShipMode
                        ? t("pop_no_results")
                        : t("pop_run_load_prompt")}
                    </td>
                  </tr>
                ) : (
                  rows.map((doc) => (
                    <tr
                      key={`${doc.ship_item_id}-${doc.id}`}
                      className="border-b border-border/60 hover:bg-muted/40 cursor-pointer transition-colors"
                      onClick={() => void openDetail(doc)}
                    >
                      <td className="p-3">
                        <div className="font-medium truncate max-w-[200px]">
                          {doc.file_name}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          ID {doc.id}
                        </div>
                      </td>
                      <td className="p-3 font-mono">{doc.ship_item_id}</td>
                      <td className="p-3">
                        {doc.ship_item?.customer_name ?? "—"}
                      </td>
                      <td className="p-3">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px]",
                            statusBadgeClass(doc.status),
                          )}
                        >
                          {normalizeStatus(doc.status)}
                        </Badge>
                      </td>
                      <td className="p-3 text-muted-foreground whitespace-nowrap">
                        {doc.upload_date
                          ? new Date(doc.upload_date).toLocaleString()
                          : "—"}
                      </td>
                      <td className="p-3">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            void openDetail(doc);
                          }}
                        >
                          {t("view")}
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {(appliedShipItemId != null || hasCrossShipMode) && total > 0 ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 border-t bg-muted/20">
              <p className="text-xs text-muted-foreground">
                {t("showing_pagination", {
                  start: offset + 1,
                  end: Math.min(offset + rows.length, total),
                  total,
                })}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  disabled={offset === 0}
                  onClick={() =>
                    setOffset((o) => Math.max(0, o - PAGE_SIZE))
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-xs font-medium tabular-nums">
                  {page} / {pageCount}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  disabled={offset + PAGE_SIZE >= total}
                  onClick={() => setOffset((o) => o + PAGE_SIZE)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2 pr-8">
              <Receipt className="h-5 w-5 text-brand-primary shrink-0" />
              {t("pop_detail_title")}
            </SheetTitle>
            <SheetDescription>
              {selected
                ? `${selected.file_name} · ${t("pop_col_ship_item")} ${selected.ship_item_id}`
                : ""}
            </SheetDescription>
          </SheetHeader>

          {detailLoading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <Loader2 className="h-10 w-10 animate-spin text-brand-primary/50" />
              <p className="text-sm">{t("loading")}</p>
            </div>
          ) : detail ? (
            <div className="mt-6 space-y-6 text-sm">
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2 items-center">
                  <Badge
                    variant="outline"
                    className={cn(statusBadgeClass(detail.status))}
                  >
                    {normalizeStatus(detail.status)}
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">
                    {detail.document_type}
                  </span>
                </div>
                <p>
                  <span className="text-muted-foreground">{t("pop_uploader")}: </span>
                  {detail.uploader}
                </p>
                {detail.file_path ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => window.open(detail.file_path, "_blank")}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    {t("pop_open_file")}
                  </Button>
                ) : null}
              </div>

              <Separator />

              {paymentSummary ? (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("pop_payment_summary")}
                  </h3>
                  <p>
                    <span className="text-muted-foreground">
                      {t("name")}:{" "}
                    </span>
                    {paymentSummary.customer_name}
                  </p>
                  <p>
                    <span className="text-muted-foreground">
                      {t("amount")}:{" "}
                    </span>
                    {paymentSummary.total_amount}{" "}
                    {paymentSummary.currency}
                  </p>
                  <p>
                    <span className="text-muted-foreground">
                      {t("status")}:{" "}
                    </span>
                    {paymentSummary.payment_status}
                  </p>
                  {timelineEvents.length > 0 && (
                    <div className="pt-1 space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {t("pop_payment_timeline")}
                      </p>
                      <ul className="space-y-1 text-xs">
                        {timelineEvents.map((event, idx) => (
                          <li key={idx} className="text-muted-foreground">
                            {String(event.event ?? "EVENT")} -{" "}
                            {event.timestamp ? new Date(String(event.timestamp)).toLocaleString() : "—"}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : null}

              <Separator />

              <div className="space-y-2">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <History className="h-3.5 w-3.5" />
                  {t("pop_history")}
                </h3>
                {!history?.history?.length ? (
                  <p className="text-muted-foreground text-xs">
                    {t("pop_no_history")}
                  </p>
                ) : (
                  <ul className="space-y-3 border rounded-md p-3 bg-muted/30 text-xs">
                    {history.history.map((h, i) => (
                      <li key={`${h.timestamp}-${i}`} className="space-y-1">
                        <div className="flex justify-between gap-2">
                          <span className="font-medium">{h.action}</span>
                          <span className="text-muted-foreground whitespace-nowrap">
                            {new Date(h.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-muted-foreground">{h.details}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {h.user} · {h.user_role}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
};

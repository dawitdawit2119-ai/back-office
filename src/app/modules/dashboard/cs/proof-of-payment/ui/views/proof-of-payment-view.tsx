"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  exportShipItemDocumentsReport,
  getShipItemDocumentHistory,
  getShipItemDocumentsRequiredCheck,
  getShipItemDocumentsStatusSummary,
  getShipItemPaymentSummary,
  searchShipItemDocuments,
} from "@/app/modules/dashboard/cs/assign-transporter/server/api";
import {
  getCsDocumentDisplayName,
  getCsDocumentViewUrl,
  normalizeDocumentStatusForUi,
} from "@/app/modules/dashboard/cs/assign-transporter/server/cs-document-utils";
import type { CsDocumentSearchDocumentRow } from "@/app/modules/dashboard/cs/assign-transporter/server/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  History,
  Loader2,
  Search,
  Truck,
} from "lucide-react";

type SearchPayload = {
  search_term: string;
  document_type?: string;
  status?: string;
  limit: number;
  offset: number;
};

/** Filter values per pop.md (uppercase enums); responses are normalised case-insensitively. */
const DOC_TYPE_POP = "PROOF_OF_PAYMENT";

const DOC_TYPES = [
  { value: "__all__", labelKey: "pop_all_types" },
  { value: DOC_TYPE_POP, labelKey: "proof_of_payment" },
  { value: "CONTAINER_INTERCHANGE_DOCUMENT", labelKey: "pop_doc_type_interchange" },
  { value: "OTHER", labelKey: "pop_doc_type_other" },
] as const;

const STATUSES = [
  { value: "__all__", labelKey: "all_statuses" },
  { value: "PENDING", labelKey: "pending" },
  { value: "APPROVED", labelKey: "pop_status_approved" },
  { value: "REJECTED", labelKey: "pop_status_rejected" },
] as const;

const STATUS_LABEL_KEY: Record<string, string> = {
  pending: "pending",
  approved: "pop_status_approved",
  rejected: "pop_status_rejected",
};

function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const ui = normalizeDocumentStatusForUi(status);
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-xs",
        ui === "approved" &&
          "text-green-700 border-green-200 bg-green-50 dark:bg-green-950/30",
        ui === "rejected" &&
          "text-red-700 border-red-200 bg-red-50 dark:bg-red-950/30",
        ui === "pending" &&
          "text-amber-700 border-amber-200 bg-amber-50 dark:bg-amber-950/30",
      )}
    >
      {STATUS_LABEL_KEY[ui] ? t(STATUS_LABEL_KEY[ui]) : status}
    </Badge>
  );
}

export function ProofOfPaymentView() {
  const { t } = useTranslation();
  const [term, setTerm] = useState("");
  const [docType, setDocType] = useState<string>(DOC_TYPE_POP);
  const [statusFilter, setStatusFilter] = useState("__all__");
  const [limit, setLimit] = useState(50);
  const [searchPayload, setSearchPayload] = useState<SearchPayload | null>(
    null,
  );

  const [lookupInput, setLookupInput] = useState("");
  const [activeLookupId, setActiveLookupId] = useState<number | null>(null);

  const [historyFor, setHistoryFor] = useState<{
    shipItemId: number;
    docId: number;
  } | null>(null);

  const [exportDocType, setExportDocType] = useState<string>(DOC_TYPE_POP);
  const [exportStatus, setExportStatus] = useState("__all__");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [exportFormat, setExportFormat] = useState<"csv" | "json">("csv");
  const [exportLoading, setExportLoading] = useState(false);

  const searchQuery = useQuery({
    queryKey: ["cs-pop-search", searchPayload],
    queryFn: () =>
      searchShipItemDocuments({
        search_term: searchPayload!.search_term.trim(),
        document_type:
          searchPayload!.document_type &&
          searchPayload!.document_type !== "__all__"
            ? searchPayload!.document_type
            : undefined,
        status:
          searchPayload!.status && searchPayload!.status !== "__all__"
            ? searchPayload!.status
            : undefined,
        limit: searchPayload!.limit,
        offset: searchPayload!.offset,
      }),
    enabled: !!searchPayload && searchPayload.search_term.trim().length > 0,
  });

  const paymentSummaryQuery = useQuery({
    queryKey: ["cs-pop-payment-summary", activeLookupId],
    queryFn: () => getShipItemPaymentSummary(activeLookupId!),
    enabled: activeLookupId != null,
  });

  const statusSummaryQuery = useQuery({
    queryKey: ["cs-pop-status-summary", activeLookupId],
    queryFn: () => getShipItemDocumentsStatusSummary(activeLookupId!),
    enabled: activeLookupId != null,
  });

  const requiredCheckQuery = useQuery({
    queryKey: ["cs-pop-required", activeLookupId],
    queryFn: () =>
      getShipItemDocumentsRequiredCheck(activeLookupId!, {
        document_types: DOC_TYPE_POP,
        allowed_statuses: "APPROVED",
      }),
    enabled: activeLookupId != null,
  });

  const historyQuery = useQuery({
    queryKey: ["cs-pop-history", historyFor],
    queryFn: () =>
      getShipItemDocumentHistory(historyFor!.shipItemId, historyFor!.docId),
    enabled: !!historyFor,
  });

  const runSearch = () => {
    const q = term.trim();
    if (!q) {
      toast.error(t("pop_search_required"));
      return;
    }
    setSearchPayload({
      search_term: q,
      document_type: docType,
      status: statusFilter,
      limit,
      offset: 0,
    });
  };

  const offset = searchPayload?.offset ?? 0;
  const total = searchQuery.data?.total ?? 0;
  const canPrev = offset > 0;
  const canNext = searchQuery.data != null && offset + limit < total;

  const setPageOffset = (next: number) => {
    if (!searchPayload) return;
    setSearchPayload({ ...searchPayload, offset: Math.max(0, next) });
  };

  const loadLookup = () => {
    const id = parseInt(lookupInput.trim(), 10);
    if (Number.isNaN(id) || id < 1) {
      toast.error(t("pop_invalid_ship_item_id"));
      return;
    }
    setActiveLookupId(id);
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const result = await exportShipItemDocumentsReport({
        document_type: exportDocType !== "__all__" ? exportDocType : undefined,
        status: exportStatus !== "__all__" ? exportStatus : undefined,
        date_from: dateFrom.trim() || undefined,
        date_to: dateTo.trim() || undefined,
        format: exportFormat,
      });

      if (result instanceof Blob) {
        const url = URL.createObjectURL(result);
        const a = document.createElement("a");
        a.href = url;
        a.download = "documents_export.csv";
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(result, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "documents_export.json";
        a.click();
        URL.revokeObjectURL(url);
      }
      toast.success(t("pop_export_started"));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : t("pop_export_failed");
      toast.error(msg);
    } finally {
      setExportLoading(false);
    }
  };

  const shipmentLink = (shipmentId: number) =>
    `/dashboard/cs/assign-transporter/${shipmentId}`;

  const docRows = searchQuery.data?.documents ?? [];

  const formatDocTypeLabel = (type: string) =>
    type
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="space-y-8 p-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {t("proof_of_payment")}
        </h1>
        <p className="text-muted-foreground mt-1">{t("pop_description")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Search className="h-5 w-5 text-brand-primary" />
            {t("search")}
          </CardTitle>
          <CardDescription>{t("pop_search_term_hint")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="pop-term">{t("pop_search_term")}</Label>
              <Input
                id="pop-term"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder={t("pop_search_term_hint")}
                onKeyDown={(e) => e.key === "Enter" && runSearch()}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("pop_document_type")}</Label>
              <Select value={docType} onValueChange={setDocType}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOC_TYPES.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {t(d.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("status")}</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {t(s.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-limit">{t("pop_limit")}</Label>
              <Input
                id="pop-limit"
                type="number"
                min={1}
                max={500}
                value={limit}
                onChange={(e) =>
                  setLimit(
                    Math.min(500, Math.max(1, Number(e.target.value) || 50)),
                  )
                }
              />
            </div>
          </div>
          <Button
            type="button"
            onClick={runSearch}
            disabled={searchQuery.isFetching}
          >
            {searchQuery.isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Search className="h-4 w-4 mr-2" />
            )}
            {t("pop_run_search")}
          </Button>

          {searchQuery.isError && (
            <p className="text-sm text-destructive">
              {(searchQuery.error as Error)?.message ??
                t("fail_load_documents")}
            </p>
          )}

          {docRows.length > 0 && (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("pop_ship_item")}</TableHead>
                    <TableHead>{t("type")}</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead>{t("name")}</TableHead>
                    <TableHead>{t("pop_customer")}</TableHead>
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {docRows.map((row: CsDocumentSearchDocumentRow) => {
                    const viewUrl = getCsDocumentViewUrl(row);
                    const si = row.ship_item;
                    return (
                      <TableRow key={row.id}>
                        <TableCell className="font-mono text-sm">
                          {row.ship_item_id}
                        </TableCell>
                        <TableCell className="text-sm">
                          {formatDocTypeLabel(row.document_type)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={row.status} />
                        </TableCell>
                        <TableCell className="max-w-[180px] truncate text-sm">
                          {getCsDocumentDisplayName(row)}
                        </TableCell>
                        <TableCell className="text-sm">
                          {si?.customer_name ?? "—"}
                        </TableCell>
                        <TableCell className="text-right space-x-1">
                          {viewUrl && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2"
                              title={t("view")}
                              onClick={() => window.open(viewUrl, "_blank")}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2"
                            title={t("pop_history")}
                            onClick={() =>
                              setHistoryFor({
                                shipItemId: row.ship_item_id,
                                docId: row.id,
                              })
                            }
                          >
                            <History className="h-4 w-4" />
                          </Button>
                          {si?.shipment_id != null && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2"
                              asChild
                              title={t("pop_open_ship_item")}
                            >
                              <Link href={shipmentLink(si.shipment_id)}>
                                <Truck className="h-4 w-4" />
                              </Link>
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {searchPayload && !searchQuery.isFetching && docRows.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t("no_documents_found")}
            </p>
          )}

          {searchPayload && total > 0 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {t("showing_pagination", {
                  start: offset + 1,
                  end: Math.min(offset + limit, total),
                  total,
                })}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canPrev || searchQuery.isFetching}
                  onClick={() => setPageOffset(offset - limit)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canNext || searchQuery.isFetching}
                  onClick={() => setPageOffset(offset + limit)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("pop_lookup_title")}</CardTitle>
          <CardDescription>
            {t("payment_details")} — {t("pop_payment_status")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-2">
              <Label htmlFor="pop-lookup-id">{t("pop_ship_item_id")}</Label>
              <Input
                id="pop-lookup-id"
                className="w-40"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadLookup()}
              />
            </div>
            <Button type="button" onClick={loadLookup}>
              {t("pop_load_summary")}
            </Button>
            {activeLookupId != null &&
              paymentSummaryQuery.data?.shipment_id != null && (
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={shipmentLink(paymentSummaryQuery.data.shipment_id)}
                  >
                    {t("pop_open_ship_item")}
                  </Link>
                </Button>
              )}
          </div>

          {paymentSummaryQuery.isFetching && (
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("loading")}
            </div>
          )}

          {paymentSummaryQuery.isError && (
            <p className="text-sm text-destructive">
              {(paymentSummaryQuery.error as Error)?.message}
            </p>
          )}

          {paymentSummaryQuery.data && (
            <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
              <div className="flex flex-wrap gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">
                    {t("pop_customer")}:{" "}
                  </span>
                  <span className="font-medium">
                    {paymentSummaryQuery.data.customer_name}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("pop_shipment")}:{" "}
                  </span>
                  <span className="font-mono">
                    {paymentSummaryQuery.data.shipment_id}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">{t("amount")}: </span>
                  <span className="font-medium">
                    {paymentSummaryQuery.data.total_amount}{" "}
                    {paymentSummaryQuery.data.currency}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    {t("pop_payment_status")}:{" "}
                  </span>
                  <Badge variant="secondary">
                    {paymentSummaryQuery.data.payment_status}
                  </Badge>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2">
                  {t("pop_payment_docs")}
                </h4>
                <ul className="text-sm space-y-2 list-disc pl-4">
                  {paymentSummaryQuery.data.payment_documents.map((d) => (
                    <li key={d.id}>
                      {d.file_name} — <StatusBadge status={d.status} /> —{" "}
                      {d.uploader}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2">
                  {t("pop_timeline")}
                </h4>
                <ul className="text-sm space-y-1 border-l-2 pl-3 border-muted">
                  {paymentSummaryQuery.data.payment_timeline.map((ev, i) => (
                    <li key={i}>
                      <span className="font-medium">{ev.event}</span>
                      {ev.timestamp && (
                        <span className="text-muted-foreground ml-2">
                          {new Date(ev.timestamp).toLocaleString()}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {statusSummaryQuery.data && (
            <div>
              <h4 className="text-sm font-semibold mb-2">
                {t("pop_status_summary")}
              </h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(
                  statusSummaryQuery.data.status_counts ?? {},
                ).map(([k, v]) => (
                  <span key={k} className="inline-flex items-center gap-1">
                    <StatusBadge status={k} />
                    <span className="text-sm font-semibold">{v}</span>
                  </span>
                ))}
                <span className="text-sm text-muted-foreground ml-2">
                  {t("total")}: {statusSummaryQuery.data.total_documents}
                </span>
              </div>
            </div>
          )}

          {requiredCheckQuery.data && (
            <div>
              <h4 className="text-sm font-semibold mb-2">
                {t("pop_required_check")}
              </h4>
              <p className="text-sm">
                {t("pop_has_required")}:{" "}
                <strong>
                  {requiredCheckQuery.data.has_required_documents
                    ? t("pop_yes")
                    : t("pop_no")}
                </strong>
              </p>
              {requiredCheckQuery.data.missing_document_types.length > 0 && (
                <p className="text-sm text-amber-700 mt-1">
                  {t("pop_missing_types")}:{" "}
                  {requiredCheckQuery.data.missing_document_types.join(", ")}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Download className="h-5 w-5" />
            {t("pop_export_title")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-2">
              <Label>{t("pop_document_type")}</Label>
              <Select value={exportDocType} onValueChange={setExportDocType}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOC_TYPES.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {t(d.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("status")}</Label>
              <Select value={exportStatus} onValueChange={setExportStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {t(s.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-df">{t("pop_date_from")}</Label>
              <Input
                id="pop-df"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pop-dt">{t("pop_date_to")}</Label>
              <Input
                id="pop-dt"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("pop_format")}</Label>
              <Select
                value={exportFormat}
                onValueChange={(v) => setExportFormat(v as "csv" | "json")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button type="button" onClick={handleExport} disabled={exportLoading}>
            {exportLoading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            {t("pop_export_download")}
          </Button>
        </CardContent>
      </Card>

      <Dialog
        open={!!historyFor}
        onOpenChange={(o) => !o && setHistoryFor(null)}
      >
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("pop_document_history")}</DialogTitle>
          </DialogHeader>
          {historyQuery.isFetching && (
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
          )}
          {historyQuery.isError && (
            <p className="text-sm text-destructive">
              {(historyQuery.error as Error)?.message}
            </p>
          )}
          {historyQuery.data?.history && (
            <ul className="space-y-3 text-sm">
              {historyQuery.data.history.map((h, i) => (
                <li
                  key={i}
                  className="border-l-2 pl-3 border-muted space-y-0.5"
                >
                  <div className="font-medium">{h.action}</div>
                  <div className="text-muted-foreground text-xs">
                    {new Date(h.timestamp).toLocaleString()} — {h.user} (
                    {h.user_role})
                  </div>
                  <div>{h.details}</div>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import { useState } from "react";
import { CheckCircle2, Eye, FileText, Loader2, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  useReviewShipDocument,
  useShipDocumentsForReview,
  type ShipDocument,
} from "../../hooks/use-ship-documents-review";

const STATUS_STYLES: Record<string, string> = {
  approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300",
  in_active: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
};

const REASON_MAX = 500;

/**
 * Bill of Lading / Packing List review for CS (GET /cs/{ship_id}/documents,
 * PATCH /cs/ship-documents/{id}). Self-contained: drop-in replacement for the
 * read-only "Associated documents" card in the shipment detail view.
 */
export function ShipDocumentsReviewCard({
  shipId,
  className,
}: {
  shipId: number | string;
  className?: string;
}) {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useShipDocumentsForReview(shipId);
  const review = useReviewShipDocument();
  const [rejecting, setRejecting] = useState<ShipDocument | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  const docLabel = (type: string) =>
    type === "BILL_OF_LADING"
      ? t("sdr_bill_of_lading")
      : type === "PACKING_LIST"
        ? t("sdr_packing_list")
        : type === "OTHER"
          ? t("sdr_other_document")
          : type.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

  const onError = (err: unknown) =>
    toast.error(err instanceof ApiError && err.message ? err.message : t("sdr_action_failed"));

  const approve = (doc: ShipDocument) =>
    review.mutate(
      { documentId: doc.id, status: "approved" },
      {
        onSuccess: () => toast.success(t("sdr_approved_toast", { document: docLabel(doc.document_type) })),
        onError,
      },
    );

  const confirmReject = () => {
    if (!rejecting) return;
    const value = reason.trim();
    if (value.length < 3) {
      setReasonError(t("sdr_reason_required"));
      return;
    }
    review.mutate(
      { documentId: rejecting.id, status: "in_active", rejectionReason: value },
      {
        onSuccess: () => {
          toast.success(t("sdr_rejected_toast", { document: docLabel(rejecting.document_type) }));
          setRejecting(null);
          setReason("");
        },
        onError,
      },
    );
  };

  const documents = data?.documents ?? [];
  const pendingCount = documents.filter((d) => d.status === "pending").length;

  return (
    <Card className={cn("border-zinc-200 dark:border-zinc-800 shadow-sm lg:flex-1 lg:min-w-0", className)}>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <FileText className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
          {t("sdr_title")}
          {pendingCount > 0 && (
            <span className="ml-1 rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-semibold text-yellow-800">
              {t("sdr_pending_count", { count: pendingCount })}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : isError ? (
          <p className="text-sm text-destructive">{t("sdr_load_failed")}</p>
        ) : documents.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("sdr_no_documents")}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {documents.map((doc) => {
              const label = docLabel(doc.document_type);
              const busy = review.isPending && review.variables?.documentId === doc.id;
              return (
                <div
                  key={doc.id}
                  className="flex flex-col gap-3 p-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "p-2.5 rounded-lg shrink-0",
                          doc.document_type === "PACKING_LIST"
                            ? "text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400"
                            : "text-blue-600 bg-blue-50 dark:bg-blue-950/30 dark:text-blue-400",
                        )}
                      >
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 block truncate">
                          {label}
                        </span>
                        <span
                          className={cn(
                            "inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                            STATUS_STYLES[doc.status] ?? STATUS_STYLES.pending,
                          )}
                        >
                          {t(`sdr_status_${doc.status}`, { defaultValue: doc.status })}
                        </span>
                      </div>
                    </div>
                    {doc.presigned_url && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-zinc-400 hover:text-brand-primary rounded-full shrink-0"
                        title={t("sdr_view", { document: label })}
                        aria-label={t("sdr_view", { document: label })}
                        onClick={() => window.open(doc.presigned_url ?? "", "_blank", "noopener,noreferrer")}
                      >
                        <Eye className="h-5 w-5" />
                      </Button>
                    )}
                  </div>
                  {doc.rejection_reason && (
                    <p className="text-xs text-rose-600">
                      {t("sdr_rejection_reason")}: {doc.rejection_reason}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {doc.status !== "approved" && (
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-600/90 text-white"
                        disabled={review.isPending}
                        onClick={() => approve(doc)}
                      >
                        {busy && review.variables?.status === "approved" ? (
                          <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        )}
                        {t("sdr_approve")}
                      </Button>
                    )}
                    {doc.status !== "in_active" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-rose-300 text-rose-700 hover:bg-rose-50"
                        disabled={review.isPending}
                        onClick={() => {
                          setRejecting(doc);
                          setReason("");
                          setReasonError(null);
                        }}
                      >
                        <XCircle className="mr-1 h-3.5 w-3.5" />
                        {t("sdr_reject")}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <Dialog open={!!rejecting} onOpenChange={(open) => !open && !review.isPending && setRejecting(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>{t("sdr_reject_title")}</DialogTitle>
            <DialogDescription>
              {t("sdr_reject_description", { document: rejecting ? docLabel(rejecting.document_type) : "" })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="ship-doc-reject-reason">{t("sdr_reason_label")}</Label>
            <textarea
              id="ship-doc-reject-reason"
              rows={4}
              maxLength={REASON_MAX}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError(null);
              }}
              placeholder={t("sdr_reason_placeholder")}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[80px]"
              disabled={review.isPending}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="text-destructive">{reasonError}</span>
              <span>
                {reason.length}/{REASON_MAX}
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)} disabled={review.isPending}>
              {t("cancel")}
            </Button>
            <Button
              className="bg-destructive hover:bg-destructive/90 text-white"
              onClick={confirmReject}
              disabled={review.isPending}
            >
              {review.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("sdr_reject_confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

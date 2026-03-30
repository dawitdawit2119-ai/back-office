"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Loader2, FileText, Eye, AlertCircle } from "lucide-react";
import { useShipItemDocuments } from "../../server/hooks/use-ship-item-documents";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  getCsDocumentDisplayName,
  getCsDocumentViewUrl,
  normalizeDocumentStatusForUi,
} from "../../server/cs-document-utils";

interface ShipItemDocumentsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shipItemId: number | null;
}

export const ShipItemDocumentsModal = ({
  open,
  onOpenChange,
  shipItemId,
}: ShipItemDocumentsModalProps) => {
  const { t } = useTranslation();
  const idOk =
    shipItemId != null &&
    Number.isFinite(Number(shipItemId)) &&
    Number(shipItemId) > 0;

  const {
    data: documents,
    isError,
    isPending,
    isFetching,
  } = useShipItemDocuments(shipItemId, undefined, open);

  const isInitialLoading =
    idOk && !isError && documents === undefined && (isPending || isFetching);

  // Helper to format document type
  const formatDocType = (type: string) => {
    return type
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-brand-primary" />
            {t("ship_item_documents")}
          </DialogTitle>
          <DialogDescription>
            {t("assignment_documents_description")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2 min-h-[200px]">
          {open && !idOk ? (
            <div className="flex flex-col items-center justify-center h-40 gap-3 text-amber-600">
              <AlertCircle className="h-8 w-8" />
              <p className="text-sm text-center px-4">
                {t("ship_item_docs_missing_id")}
              </p>
            </div>
          ) : isInitialLoading ? (
            <div className="flex flex-col items-center justify-center h-40 gap-3 text-zinc-500">
              <Loader2 className="h-8 w-8 animate-spin text-brand-primary/50" />
              <p className="text-sm">{t("loading_documents")}</p>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center h-40 gap-3 text-red-500">
              <AlertCircle className="h-8 w-8" />
              <p className="text-sm">{t("failed_load_documents")}</p>
            </div>
          ) : Array.isArray(documents) && documents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 gap-3 text-zinc-400">
              <div className="p-3 bg-zinc-50 dark:bg-zinc-900 rounded-full">
                <FileText className="h-8 w-8 opacity-50" />
              </div>
              <p className="text-sm">{t("no_documents_found")}</p>
            </div>
          ) : documents && documents.length > 0 ? (
            <div className="grid gap-3 py-2">
              {documents.map((doc) => {
                const viewUrl = getCsDocumentViewUrl(doc);
                const displayName = getCsDocumentDisplayName(doc);
                const statusUi = doc.status
                  ? normalizeDocumentStatusForUi(doc.status)
                  : null;
                const dateStr =
                  doc.upload_date || doc.created_at || doc.updated_at;
                return (
                  <div
                    key={doc.id}
                    className="group flex items-center justify-between p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-brand-primary/30 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "p-2 rounded-md",
                          "bg-brand-primary/10 text-brand-primary",
                        )}
                      >
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {formatDocType(doc.document_type)}
                          </span>
                          {doc.status && statusUi && (
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] h-4 px-1 py-0 border-zinc-200 dark:border-zinc-700",
                                statusUi === "approved" &&
                                  "text-green-600 bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800",
                                statusUi === "rejected" &&
                                  "text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800",
                                statusUi === "pending" &&
                                  "text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800",
                              )}
                            >
                              {doc.status}
                            </Badge>
                          )}
                        </div>
                        <p
                          className="text-xs text-zinc-600 dark:text-zinc-400 truncate max-w-[280px] sm:max-w-[360px]"
                          title={displayName}
                        >
                          {displayName}
                        </p>
                        {doc.uploader && (
                          <p className="text-[10px] text-zinc-500">
                            {t("pop_uploader")}: {doc.uploader}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-zinc-500 font-mono">
                          <span>ID: {doc.id}</span>
                          <span>•</span>
                          <span>Org: {doc.organization_id ?? "N/A"}</span>
                          <span>•</span>
                          <span>Container: {doc.container_id ?? "N/A"}</span>
                          {doc.expired_at && (
                            <>
                              <span>•</span>
                              <span className="text-amber-600">
                                Exp:{" "}
                                {new Date(doc.expired_at).toLocaleDateString()}
                              </span>
                            </>
                          )}
                          {dateStr && (
                            <>
                              <span>•</span>
                              <span>{new Date(dateStr).toLocaleString()}</span>
                            </>
                          )}
                        </div>

                        {doc.rejection_reason && (
                          <div className="text-[11px] text-red-600 bg-red-50 dark:bg-red-900/10 px-2 py-1 rounded mt-1">
                            {t("reason")}: {doc.rejection_reason}
                          </div>
                        )}
                      </div>
                    </div>

                    {viewUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-full text-zinc-400 hover:text-brand-primary hover:bg-brand-primary/5"
                        onClick={() => window.open(viewUrl, "_blank")}
                        title="View Document"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
};

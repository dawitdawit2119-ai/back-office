"use client";

import { useEffect, useState } from "react";
import { Check, X, Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import { useDocumentPreview } from "../../hooks/use-document-preview";
import { RejectDocumentModal } from "./reject-document-modal";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: number | null;
  documentType?: string;
  status?: string;
  onApprove: (documentId: number) => void;
  onReject: (documentId: number, reason: string) => void;
  isUpdating?: boolean;
};

function formatDocumentType(type: string) {
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function DocumentPreviewModal({
  open,
  onOpenChange,
  documentId,
  documentType = "",
  status,
  onApprove,
  onReject,
  isUpdating,
}: Props) {
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const { getPreviewUrl } = useDocumentPreview();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isPending = (status ?? "").toLowerCase() === "pending";

  useEffect(() => {
    if (!open || !documentId) {
      setPreviewUrl(null);
      return;
    }
    setLoading(true);
    setPreviewUrl(null);
    getPreviewUrl(documentId)
      .then((url) => setPreviewUrl(url))
      .finally(() => setLoading(false));
  }, [open, documentId, getPreviewUrl]);

  const handleApprove = () => {
    if (documentId) onApprove(documentId);
  };

  const handleRejectClick = () => {
    setRejectModalOpen(true);
  };

  const handleRejectConfirm = (reason: string) => {
    if (documentId) {
      setRejectModalOpen(false);
      onReject(documentId, reason);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="sm:max-w-4xl h-[85vh] flex flex-col p-0"
          showCloseButton
        >
          <DialogHeader className="px-6 pt-6 pb-4 shrink-0">
            <DialogTitle>
              {documentType
                ? formatDocumentType(documentType)
                : "Document Preview"}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 min-h-0 px-6 pb-4">
            {loading ? (
              <div className="flex h-64 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : previewUrl ? (
              <iframe
                src={previewUrl}
                title="Document preview"
                className="w-full h-full min-h-[400px] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white"
                sandbox="allow-same-origin allow-scripts"
              />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-sm text-muted-foreground">
                Failed to load document
              </div>
            )}
          </div>

          {isPending && (
            <DialogFooter className="px-6 py-4 border-t shrink-0">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isUpdating}
              >
                Close
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={handleRejectClick}
                  disabled={isUpdating}
                >
                  <X className="h-4 w-4 mr-2" />
                  Reject
                </Button>
                <Button
                  onClick={handleApprove}
                  disabled={isUpdating}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4 mr-2" />
                  )}
                  Approve
                </Button>
              </div>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <RejectDocumentModal
        open={rejectModalOpen}
        onOpenChange={setRejectModalOpen}
        documentType={documentType}
        onConfirm={handleRejectConfirm}
        isLoading={isUpdating}
      />
    </>
  );
}

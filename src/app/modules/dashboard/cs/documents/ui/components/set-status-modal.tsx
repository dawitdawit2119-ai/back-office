"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type StatusType = "approved" | "pending" | "in_active";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: StatusType;
  documentType?: string;
  onConfirm: (reason: string) => void;
  isLoading?: boolean;
};

const STATUS_LABELS: Record<StatusType, string> = {
  approved: "Approve",
  pending: "Set as Pending",
  in_active: "Set as Inactive",
};

export function SetStatusModal({
  open,
  onOpenChange,
  status,
  documentType,
  onConfirm,
  isLoading,
}: Props) {
  const [reason, setReason] = useState("");

  const handleConfirm = () => {
    onConfirm(reason.trim());
    setReason("");
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) setReason("");
    onOpenChange(next);
  };

  const label = STATUS_LABELS[status];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]" showCloseButton>
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            {documentType
              ? `Change this ${documentType.replace(/_/g, " ").toLowerCase()} document to ${status === "approved" ? "approved" : status === "pending" ? "pending" : "inactive"}.`
              : `Change this document status.`}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="status-reason">Reason (optional)</Label>
            <textarea
              id="status-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Add a note or reason..."
              rows={3}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 min-h-[60px]"
              disabled={isLoading}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className={
              status === "in_active"
                ? "bg-destructive hover:bg-destructive/90 text-white"
                : ""
            }
          >
            {isLoading ? "Updating…" : label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

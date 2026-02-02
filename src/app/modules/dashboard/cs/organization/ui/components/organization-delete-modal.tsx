"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Organization } from "../../hooks/use-organizations";

type Props = {
  open: boolean;
  organization: Organization | null;
  isDeleting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function OrganizationDeleteModal({
  open,
  organization,
  isDeleting,
  onClose,
  onConfirm,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? onClose() : null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete organization?</DialogTitle>
        </DialogHeader>

        <div className="text-sm text-muted-foreground space-y-2">
          <p>
            Are you sure you want to delete{" "}
            <span className="font-medium text-foreground">
              {organization?.name || `Organization #${organization?.id}`}
            </span>
            ?
          </p>
          <p>This action is a soft delete in the backend.</p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={!organization || !!isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

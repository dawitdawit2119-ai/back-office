"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? onClose() : null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('delete_org_title')}</DialogTitle>
        </DialogHeader>

        <div className="text-sm text-muted-foreground space-y-2">
          <p>
            {t('delete_org_confirm', {
              name: organization?.name || `${t('organization')} #${organization?.id}`,
            })}
          </p>
          <p>{t('soft_delete_notice')}</p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={!organization || !!isDeleting}
          >
            {isDeleting ? t('deleting') : t('delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

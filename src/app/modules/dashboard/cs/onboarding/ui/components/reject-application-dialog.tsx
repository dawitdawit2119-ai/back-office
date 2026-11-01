"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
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
import { REVIEW_REASON_MAX, REVIEW_REASON_MIN } from "../../server/types";
import { textareaClass } from "./onboarding-shared";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationName: string;
  isLoading?: boolean;
  onConfirm: (reason: string) => void;
};

export function RejectApplicationDialog({
  open,
  onOpenChange,
  organizationName,
  isLoading,
  onConfirm,
}: Props) {
  const { t } = useTranslation("onboarding");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const close = (next: boolean) => {
    if (isLoading) return;
    if (!next) {
      setReason("");
      setError(null);
    }
    onOpenChange(next);
  };

  const submit = () => {
    const value = reason.trim();
    if (value.length < REVIEW_REASON_MIN) {
      setError(t("reason_too_short", { count: REVIEW_REASON_MIN }));
      return;
    }
    onConfirm(value);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t("reject_title")}</DialogTitle>
          <DialogDescription>{t("reject_description", { name: organizationName })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <Label htmlFor="onboarding-reject-reason">{t("reason_label")}</Label>
          <textarea
            id="onboarding-reject-reason"
            rows={4}
            maxLength={REVIEW_REASON_MAX}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError(null);
            }}
            placeholder={t("reject_reason_placeholder")}
            className={textareaClass}
            disabled={isLoading}
            aria-invalid={!!error}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span className="text-destructive">{error}</span>
            <span>
              {reason.trim().length}/{REVIEW_REASON_MAX}
            </span>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => close(false)} disabled={isLoading}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={isLoading}
            className="bg-destructive hover:bg-destructive/90 text-white"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("reject_confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

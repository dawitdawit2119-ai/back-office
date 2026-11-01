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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  DOCUMENT_REASON_MAX,
  DOCUMENT_REASON_MIN,
  MAX_DOCUMENT_REJECTIONS,
  REVIEW_REASON_MAX,
  REVIEW_REASON_MIN,
  type DocumentRejection,
  type ReviewDocument,
} from "../../server/types";
import { DocumentStatusBadge, textareaClass, useDocumentTypeLabel } from "./onboarding-shared";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documents: ReviewDocument[];
  /** Pre-selected document ids (e.g. a document CS clicked "reject" on). */
  initialSelected?: number[];
  isLoading?: boolean;
  onConfirm: (reason: string, rejections: DocumentRejection[]) => void;
};

export function RequestChangesDialog(props: Props) {
  // Remount the form each time the dialog opens so it starts clean.
  return props.open ? <RequestChangesForm {...props} /> : null;
}

function RequestChangesForm({
  open,
  onOpenChange,
  documents,
  initialSelected = [],
  isLoading,
  onConfirm,
}: Props) {
  const { t } = useTranslation("onboarding");
  const docLabel = useDocumentTypeLabel();
  const [reason, setReason] = useState("");
  const [selected, setSelected] = useState<Record<number, string>>(() =>
    Object.fromEntries(initialSelected.map((id) => [id, ""])),
  );
  const [error, setError] = useState<string | null>(null);

  // Only documents still counting for review can be rejected.
  const rejectable = documents.filter((d) => d.status !== "in_active");

  const toggle = (id: number, on: boolean) => {
    setError(null);
    setSelected((prev) => {
      const next = { ...prev };
      if (on) next[id] = prev[id] ?? "";
      else delete next[id];
      return next;
    });
  };

  const submit = () => {
    const value = reason.trim();
    if (value.length < REVIEW_REASON_MIN) {
      setError(t("reason_too_short", { count: REVIEW_REASON_MIN }));
      return;
    }
    const rejections: DocumentRejection[] = Object.entries(selected).map(([id, r]) => ({
      document_id: Number(id),
      reason: r.trim(),
    }));
    if (rejections.length > MAX_DOCUMENT_REJECTIONS) {
      setError(t("too_many_documents", { count: MAX_DOCUMENT_REJECTIONS }));
      return;
    }
    if (rejections.some((r) => r.reason.length < DOCUMENT_REASON_MIN)) {
      setError(t("document_reason_too_short", { count: DOCUMENT_REASON_MIN }));
      return;
    }
    onConfirm(value, rejections);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isLoading) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("request_changes_title")}</DialogTitle>
          <DialogDescription>{t("request_changes_description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="onboarding-changes-reason">{t("reason_label")}</Label>
            <textarea
              id="onboarding-changes-reason"
              rows={3}
              maxLength={REVIEW_REASON_MAX}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder={t("request_changes_reason_placeholder")}
              className={textareaClass}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">{t("documents_to_reject")}</p>
            <p className="text-xs text-muted-foreground">{t("documents_to_reject_hint")}</p>
            {rejectable.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("no_documents_uploaded")}</p>
            ) : (
              <ul className="space-y-2">
                {rejectable.map((doc) => {
                  const checked = doc.id in selected;
                  return (
                    <li
                      key={doc.id}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 space-y-2"
                    >
                      <label className="flex items-center gap-3 cursor-pointer">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) => toggle(doc.id, v === true)}
                          disabled={isLoading}
                        />
                        <span className="text-sm font-medium flex-1">{docLabel(doc.document_type)}</span>
                        <DocumentStatusBadge status={doc.status} />
                      </label>
                      {checked && (
                        <Input
                          value={selected[doc.id] ?? ""}
                          maxLength={DOCUMENT_REASON_MAX}
                          onChange={(e) =>
                            setSelected((prev) => ({ ...prev, [doc.id]: e.target.value }))
                          }
                          placeholder={t("document_reason_placeholder")}
                          disabled={isLoading}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={isLoading}
            className="bg-amber-600 hover:bg-amber-600/90 text-white"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("request_changes_confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

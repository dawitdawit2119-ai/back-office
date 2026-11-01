"use client";

import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NOTE_MAX, NOTE_MIN_OVERRIDE } from "../../lib/constants";
import { useVerificationReasons } from "../../lib/hooks";
import { REASON_CODES, type CheckResult, type ReasonOption, type ReasonPayload } from "../../lib/types";
import { useVerificationLabels } from "./badges";
import { useCheckMessage } from "./checks-list";

export const textareaClass =
  "flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 min-h-[80px]";

/** Reject / reverse: reason code (GET /cs/verification-reasons) + note. Note required for "other". */
export function ReasonDialog({
  open,
  onOpenChange,
  mode,
  isLoading,
  suggestedReason,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "reject" | "reverse";
  isLoading?: boolean;
  suggestedReason?: string;
  onConfirm: (payload: ReasonPayload) => void;
}) {
  const { t } = useTranslation("verification");
  const labels = useVerificationLabels();
  const { data: reasons, isLoading: reasonsLoading } = useVerificationReasons();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Server list when available; contract list as a fallback so CS is never blocked.
  const options: ReasonOption[] =
    reasons && reasons.length > 0 ? reasons : REASON_CODES.map((code) => ({ code, label_en: null }));
  const selected = reason || suggestedReason || "";

  const close = (next: boolean) => {
    if (isLoading) return;
    if (!next) {
      setReason("");
      setNote("");
      setError(null);
    }
    onOpenChange(next);
  };

  const submit = () => {
    if (!selected) {
      setError(t("reason_required"));
      return;
    }
    const value = note.trim();
    if ((selected === "other" || mode === "reverse") && value.length < NOTE_MIN_OVERRIDE) {
      setError(t("note_too_short", { count: NOTE_MIN_OVERRIDE }));
      return;
    }
    onConfirm({ reason_code: selected, note: value || undefined });
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{mode === "reject" ? t("reject_title") : t("reverse_title")}</DialogTitle>
          <DialogDescription>{mode === "reject" ? t("reject_description") : t("reverse_description")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="vr-reason">{t("reason_label")}</Label>
            <Select
              value={selected || undefined}
              onValueChange={(v) => {
                setReason(v);
                setError(null);
              }}
              disabled={isLoading || reasonsLoading}
            >
              <SelectTrigger id="vr-reason" className="w-full">
                <SelectValue placeholder={reasonsLoading ? t("loading") : t("reason_placeholder")} />
              </SelectTrigger>
              <SelectContent>
                {options.map((r) => (
                  <SelectItem key={r.code} value={r.code}>
                    {labels.reason(r.code, r.label_en)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vr-note">
              {t("note_label")}
              {selected !== "other" && mode === "reject" && <span className="ml-1 font-normal text-muted-foreground">({t("optional")})</span>}
            </Label>
            <textarea
              id="vr-note"
              rows={3}
              maxLength={NOTE_MAX}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setError(null);
              }}
              placeholder={t("note_placeholder_uploader")}
              className={textareaClass}
              disabled={isLoading}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="text-destructive">{error}</span>
              <span>
                {note.trim().length}/{NOTE_MAX}
              </span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => close(false)} disabled={isLoading}>
            {t("cancel")}
          </Button>
          <Button type="button" variant="destructive" onClick={submit} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "reject" ? t("reject_confirm") : t("reverse_confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** 409 CHECKS_FAILING: show still-failing checks, "Approve anyway" requires a note → override=true. */
export function OverrideDialog({
  open,
  onOpenChange,
  failing,
  isLoading,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  failing: CheckResult[];
  isLoading?: boolean;
  onConfirm: (note: string) => void;
}) {
  const { t } = useTranslation("verification");
  const labels = useVerificationLabels();
  const message = useCheckMessage();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const close = (next: boolean) => {
    if (isLoading) return;
    if (!next) {
      setNote("");
      setError(null);
    }
    onOpenChange(next);
  };

  const submit = () => {
    const value = note.trim();
    if (value.length < NOTE_MIN_OVERRIDE) {
      setError(t("note_too_short", { count: NOTE_MIN_OVERRIDE }));
      return;
    }
    onConfirm(value);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            {t("override_title")}
          </DialogTitle>
          <DialogDescription>{t("override_description")}</DialogDescription>
        </DialogHeader>
        <ul className="max-h-56 space-y-2 overflow-y-auto">
          {failing.length === 0 && <li className="text-sm text-muted-foreground">{t("override_unknown_checks")}</li>}
          {failing.map((c, i) => (
            <li
              key={`${c.code}-${i}`}
              className="rounded-md border border-rose-200 bg-rose-50/60 p-2 text-sm dark:border-rose-900 dark:bg-rose-950/20"
            >
              <p className="font-medium">{labels.check(c.code)}</p>
              <p className="text-xs text-zinc-700 dark:text-zinc-300">{message(c)}</p>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5">
          <Label htmlFor="vo-note">{t("override_note_label")}</Label>
          <textarea
            id="vo-note"
            rows={3}
            maxLength={NOTE_MAX}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setError(null);
            }}
            placeholder={t("override_note_placeholder")}
            className={textareaClass}
            disabled={isLoading}
            aria-invalid={!!error}
          />
          <p className="text-xs text-destructive">{error}</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => close(false)} disabled={isLoading}>
            {t("cancel")}
          </Button>
          <Button type="button" variant="destructive" onClick={submit} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("approve_anyway")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Keyboard shortcuts legend for the review page. */
export function ShortcutsLegend() {
  const { t } = useTranslation("verification");
  const keys: [string, string][] = [
    ["A", t("shortcut_approve")],
    ["R", t("shortcut_reject")],
    ["N", t("shortcut_next")],
    ["C", t("shortcut_claim")],
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground" aria-label={t("shortcuts_title")}>
      <span className="font-medium">{t("shortcuts_title")}:</span>
      {keys.map(([k, label]) => (
        <span key={k} className="inline-flex items-center gap-1">
          <kbd className="rounded border bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-foreground shadow-sm dark:bg-zinc-900">{k}</kbd>
          {label}
        </span>
      ))}
    </div>
  );
}

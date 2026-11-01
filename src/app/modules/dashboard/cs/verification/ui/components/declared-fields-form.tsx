"use client";

import { Pencil, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { FieldDef } from "../../lib/constants";
import type { Draft } from "../../lib/fields";
import { BANKS } from "../../lib/types";
import { useVerificationLabels } from "./badges";

const textareaClass =
  "flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Declared fields as an editable form. `initial` is what the uploader declared (or what CS already
 * confirmed); edited fields are highlighted and become `confirmed_fields` on approve.
 */
export function DeclaredFieldsForm({
  defs,
  draft,
  initial,
  errors,
  readOnly,
  hasDeclared,
  onChange,
  onReset,
}: {
  defs: FieldDef[];
  draft: Draft;
  initial: Draft;
  errors: Record<string, string>;
  readOnly?: boolean;
  hasDeclared: boolean;
  onChange: (key: string, value: string) => void;
  onReset: () => void;
}) {
  const { t } = useTranslation("verification");
  const labels = useVerificationLabels();
  const editedCount = defs.filter((d) => (draft[d.key] ?? "").trim() !== (initial[d.key] ?? "").trim()).length;

  if (defs.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("fields_none_for_type")}</p>;
  }

  return (
    <div className="space-y-3">
      {!hasDeclared && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          {t("fields_none_declared")}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {defs.map((def) => {
          const id = `vf-${def.key}`;
          const value = draft[def.key] ?? "";
          const edited = value.trim() !== (initial[def.key] ?? "").trim();
          const error = errors[def.key];
          const blocking = error && error !== "err_field_required";
          const inputCls = cn(
            def.mono && "font-mono",
            edited && "border-blue-400 bg-blue-50/50 dark:border-blue-700 dark:bg-blue-950/20",
            blocking && "border-destructive",
          );
          return (
            <div key={def.key} className={cn("space-y-1", def.kind === "list" && "sm:col-span-2")}>
              <Label htmlFor={id} className="flex items-center gap-1 text-xs text-muted-foreground">
                {labels.field(def.key)}
                {def.optional && <span className="font-normal">({t("optional")})</span>}
                {edited && (
                  <span className="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400">
                    <Pencil className="h-3 w-3" aria-hidden />
                    {t("field_edited")}
                  </span>
                )}
              </Label>
              {def.kind === "list" ? (
                <textarea
                  id={id}
                  rows={Math.min(6, Math.max(2, value.split("\n").length))}
                  value={value}
                  readOnly={readOnly}
                  onChange={(e) => onChange(def.key, e.target.value)}
                  placeholder={t("field_list_placeholder")}
                  className={cn(textareaClass, inputCls)}
                  aria-invalid={!!blocking}
                />
              ) : def.kind === "bank" ? (
                <Select value={value || undefined} onValueChange={(v) => onChange(def.key, v)} disabled={readOnly}>
                  <SelectTrigger id={id} className={cn("w-full", inputCls)} aria-invalid={!!blocking}>
                    <SelectValue placeholder={t("field_select_bank")} />
                  </SelectTrigger>
                  <SelectContent>
                    {BANKS.map((b) => (
                      <SelectItem key={b} value={b}>
                        {t(`bank_${b}`)}
                      </SelectItem>
                    ))}
                    {value && !(BANKS as readonly string[]).includes(value) && <SelectItem value={value}>{value}</SelectItem>}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id={id}
                  type={def.kind === "date" ? "date" : "text"}
                  inputMode={def.kind === "number" || def.kind === "digits10" ? "decimal" : undefined}
                  maxLength={def.kind === "digits10" ? 10 : 200}
                  value={value}
                  readOnly={readOnly}
                  onChange={(e) => onChange(def.key, e.target.value)}
                  className={inputCls}
                  aria-invalid={!!blocking}
                />
              )}
              {error && (
                <p className={cn("text-xs", blocking ? "text-destructive" : "text-muted-foreground")}>{t(error)}</p>
              )}
              {edited && initial[def.key] && (
                <p className="truncate text-xs text-muted-foreground">
                  {t("field_declared_was", { value: initial[def.key].replace(/\n/g, ", ") })}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {editedCount > 0 && !readOnly && (
        <div className="flex items-center justify-between rounded-md bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:bg-blue-950/30 dark:text-blue-300">
          <span>{t("fields_edited_notice", { count: editedCount })}</span>
          <Button type="button" variant="ghost" size="sm" className="h-7" onClick={onReset}>
            <Undo2 className="mr-1 h-3.5 w-3.5" />
            {t("fields_reset")}
          </Button>
        </div>
      )}
    </div>
  );
}

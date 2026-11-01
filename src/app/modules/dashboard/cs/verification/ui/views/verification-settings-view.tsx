"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, Save, Settings2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { AUTO_AGREEMENT_THRESHOLD, AUTO_MIN_DECISIONS } from "../../lib/constants";
import { errorMessage, formatPercent } from "../../lib/format";
import { useUpdateSetting, useVerificationSettings, useVerificationStats } from "../../lib/hooks";
import { RULE_MODES, type RuleMode, type ShadowAgreement, type VerificationSetting } from "../../lib/types";
import { useVerificationLabels } from "../components/badges";
import { VerificationNav } from "../components/verification-nav";

export default function VerificationSettingsView() {
  const { t } = useTranslation("verification");
  const { data, isLoading, isError, error, refetch } = useVerificationSettings();
  const { data: stats } = useVerificationStats();

  return (
    <div className="space-y-5 p-4 md:p-6">
      <VerificationNav />
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight md:text-2xl">
          <Settings2 className="h-6 w-6 text-brand-primary" />
          {t("settings_title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("settings_description")}</p>
      </div>

      <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-3">
        {RULE_MODES.map((m) => (
          <div key={m}>
            <p className="font-medium">{t(`mode_${m}`)}</p>
            <p className="text-xs text-muted-foreground">{t(`mode_${m}_help`)}</p>
          </div>
        ))}
        <p className="text-xs font-medium text-amber-700 dark:text-amber-300 md:col-span-3">
          {t("settings_guidance", { pct: Math.round(AUTO_AGREEMENT_THRESHOLD * 100), min: AUTO_MIN_DECISIONS })}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : isError || !data ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {t("settings_load_failed")} — {errorMessage(error, t)}
            </span>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-3">
          {data.map((s) => (
            <SettingRow key={s.doc_type} setting={s} agreement={stats?.shadow_agreement[s.doc_type]} />
          ))}
        </div>
      )}
    </div>
  );
}

type FormState = { mode: RuleMode; spotPct: string; trust: string; sla: string };

function toForm(s: VerificationSetting): FormState {
  return {
    mode: s.mode,
    spotPct: String(Math.round(s.spot_check_rate * 1000) / 10),
    trust: String(s.min_completed_shipments),
    sla: String(s.sla_hours),
  };
}

function SettingRow({ setting, agreement }: { setting: VerificationSetting; agreement?: ShadowAgreement }) {
  const { t } = useTranslation("verification");
  const labels = useVerificationLabels();
  const update = useUpdateSetting();
  const [form, setForm] = useState<FormState>(() => toForm(setting));
  const [confirmAuto, setConfirmAuto] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const original = toForm(setting);
  const dirty =
    setting.is_default ||
    form.mode !== original.mode ||
    form.spotPct !== original.spotPct ||
    form.trust !== original.trust ||
    form.sla !== original.sla;
  const isOther = setting.doc_type === "other";

  const rate = agreement?.rate ?? null;
  const decisions = agreement?.decisions ?? null;
  const enoughDecisions = decisions !== null && decisions >= AUTO_MIN_DECISIONS;
  const safe = rate !== null && rate >= AUTO_AGREEMENT_THRESHOLD && enoughDecisions;

  const validate = (): VerificationSetting | null => {
    const e: Record<string, string> = {};
    const spot = Number(form.spotPct);
    const trust = Number(form.trust);
    const sla = Number(form.sla);
    if (!Number.isFinite(spot) || spot < 0 || spot > 100) e.spotPct = t("err_spot_rate");
    if (!Number.isInteger(trust) || trust < 0) e.trust = t("err_trust");
    if (!Number.isFinite(sla) || sla <= 0 || sla > 720) e.sla = t("err_sla");
    setErrors(e);
    if (Object.keys(e).length) return null;
    return {
      doc_type: setting.doc_type,
      mode: form.mode,
      spot_check_rate: Math.round(spot * 10) / 1000,
      min_completed_shipments: trust,
      sla_hours: sla,
    };
  };

  const save = (skipConfirm = false) => {
    const next = validate();
    if (!next) return;
    if (!skipConfirm && next.mode === "auto" && setting.mode !== "auto") {
      setConfirmAuto(true);
      return;
    }
    update.mutate(next, {
      onSuccess: () => {
        setConfirmAuto(false);
        toast.success(t("settings_saved_toast", { type: labels.docType(setting.doc_type) }));
      },
      onError: (err) => toast.error(errorMessage(err, t)),
    });
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
        <div className="min-w-[200px] xl:w-[240px]">
          <p className="font-medium">{labels.docType(setting.doc_type)}</p>
          {setting.is_default && <p className="text-xs text-muted-foreground">{t("settings_using_defaults")}</p>}
          <div className="mt-1 text-xs">
            <span className="text-muted-foreground">{t("settings_agreement")}: </span>
            <span
              className={cn(
                "font-semibold",
                rate === null ? "text-muted-foreground" : safe ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400",
              )}
            >
              {formatPercent(rate)}
            </span>
            {decisions !== null && <span className="text-muted-foreground"> · {t("settings_decisions", { count: decisions })}</span>}
          </div>
          {rate !== null && !enoughDecisions && <p className="text-xs text-muted-foreground">{t("settings_not_enough_decisions")}</p>}
        </div>

        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">{t("settings_mode")}</Label>
            <Select value={form.mode} onValueChange={(v) => setForm((f) => ({ ...f, mode: v as RuleMode }))}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RULE_MODES.map((m) => (
                  <SelectItem key={m} value={m} disabled={isOther && m === "auto"}>
                    {t(`mode_${m}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <NumberField
            label={t("settings_spot_rate")}
            suffix="%"
            value={form.spotPct}
            error={errors.spotPct}
            onChange={(v) => setForm((f) => ({ ...f, spotPct: v }))}
            hint={t("settings_spot_rate_help")}
          />
          <NumberField
            label={t("settings_trust")}
            value={form.trust}
            error={errors.trust}
            onChange={(v) => setForm((f) => ({ ...f, trust: v }))}
            hint={t("settings_trust_help")}
          />
          <NumberField
            label={t("settings_sla")}
            suffix={t("unit_hour")}
            value={form.sla}
            error={errors.sla}
            onChange={(v) => setForm((f) => ({ ...f, sla: v }))}
            hint={t("settings_sla_help")}
          />
        </div>

        <Button size="sm" onClick={() => save()} disabled={!dirty || update.isPending} className="xl:mb-5">
          {update.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
          {t("save")}
        </Button>
      </div>
      {isOther && <p className="mt-2 text-xs text-muted-foreground">{t("settings_other_note")}</p>}
      {form.mode === "auto" && !safe && !isOther && (
        <p className="mt-2 flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          {t("settings_auto_below_threshold")}
        </p>
      )}

      <Dialog open={confirmAuto} onOpenChange={(o) => !update.isPending && setConfirmAuto(o)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              {t("auto_confirm_title", { type: labels.docType(setting.doc_type) })}
            </DialogTitle>
            <DialogDescription>{t("auto_confirm_description")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1 text-sm">
            <p>
              {t("settings_agreement")}: <strong>{formatPercent(rate)}</strong>
              {decisions !== null && ` · ${t("settings_decisions", { count: decisions })}`}
            </p>
            {!safe && <p className="text-amber-700 dark:text-amber-300">{t("auto_confirm_not_safe")}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAuto(false)} disabled={update.isPending}>
              {t("cancel")}
            </Button>
            <Button onClick={() => save(true)} disabled={update.isPending}>
              {update.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              {t("auto_confirm_button")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  error,
  suffix,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  suffix?: string;
  hint?: string;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground" title={hint}>
        {label}
      </Label>
      <div className="relative">
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(suffix && "pr-10", error && "border-destructive")}
          aria-invalid={!!error}
        />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span>}
      </div>
      <p className={cn("text-[11px] leading-tight", error ? "text-destructive" : "text-muted-foreground")}>{error ?? hint}</p>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  contractRateFormSchema,
  emptyFormValues,
  formValuesFromRate,
  toEndIso,
  toStartIso,
  type ContractRateFormErrors,
  type ContractRateFormValues,
} from "../../server/schema";
import {
  CONTAINER_SIZES,
  CONTRACT_STATUSES,
  LOCATIONS,
  PRICE_UNITS,
  type ContractRate,
  type ContractRateCreate,
  type ContractRateUpdate,
  type OrgOption,
} from "../../server/types";
import {
  contractRateErrorMessage,
  useCreateContractRate,
  useUpdateContractRate,
} from "../../server/hooks";
import { locationLabel, sizeLabel } from "./labels";

const NONE = "__none__";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rate: ContractRate | null;
  shippers: OrgOption[];
  transporters: OrgOption[];
}

export function ContractRateFormDialog({
  open,
  onOpenChange,
  rate,
  shippers,
  transporters,
}: Props) {
  const { t } = useTranslation("pricing");
  const isEdit = !!rate;
  const [values, setValues] = useState<ContractRateFormValues>(emptyFormValues);
  const [errors, setErrors] = useState<ContractRateFormErrors>({});
  const [serverError, setServerError] = useState<{ message: string; overlap: boolean } | null>(null);
  const createMut = useCreateContractRate();
  const updateMut = useUpdateContractRate();
  const pending = createMut.isPending || updateMut.isPending;

  useEffect(() => {
    if (open) {
      setValues(rate ? formValuesFromRate(rate) : emptyFormValues());
      setErrors({});
      setServerError(null);
    }
  }, [open, rate]);

  const set = <K extends keyof ContractRateFormValues>(k: K, v: ContractRateFormValues[K]) => {
    setValues((prev) => ({ ...prev, [k]: v }));
    setErrors((prev) => ({ ...prev, [k]: undefined }));
    setServerError(null);
  };

  const err = (k: keyof ContractRateFormValues) =>
    errors[k] ? <p className="text-xs text-red-600">{t(errors[k] as string)}</p> : null;

  const submit = () => {
    const parsed = contractRateFormSchema.safeParse(values);
    if (!parsed.success) {
      const next: ContractRateFormErrors = {};
      parsed.error.issues.forEach((i) => {
        const k = (i.path[0] as keyof ContractRateFormValues) ?? "root";
        if (!next[k]) next[k] = i.message;
      });
      setErrors(next);
      return;
    }
    const v = parsed.data;
    const common = {
      transporter_id: v.transporter_id ? Number(v.transporter_id) : null,
      price: Number(v.price),
      price_unit: v.price_unit,
      currency: v.currency ? v.currency.toUpperCase() : undefined,
      valid_from: toStartIso(v.valid_from),
      valid_to: v.valid_to ? toEndIso(v.valid_to) : null,
      monthly_volume_commitment: v.monthly_volume_commitment.trim()
        ? Number(v.monthly_volume_commitment)
        : null,
      status: v.status,
      notes: v.notes.trim() || null,
    };
    const onError = (e: unknown) => {
      const message = contractRateErrorMessage(e, isEdit ? "cr_update_failed" : "cr_create_failed");
      const overlap = message === t("cr_err_overlap");
      setServerError({ message, overlap });
    };
    if (isEdit && rate) {
      const body: ContractRateUpdate = common;
      updateMut.mutate({ id: rate.id, body }, { onSuccess: () => onOpenChange(false), onError });
    } else {
      const body: ContractRateCreate = {
        ...common,
        shipper_id: Number(v.shipper_id),
        origin: v.origin,
        destination: v.destination,
        container_size: v.container_size,
      };
      createMut.mutate(body, { onSuccess: () => onOpenChange(false), onError });
    }
  };

  const fieldCls = (k: keyof ContractRateFormValues) => cn(errors[k] && "border-red-400");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("cr_edit_title") : t("cr_create_title")}</DialogTitle>
          <DialogDescription>{t("cr_form_description")}</DialogDescription>
        </DialogHeader>

        {serverError && (
          <div
            role="alert"
            className={cn(
              "flex items-start gap-2 rounded-lg border px-3 py-2 text-sm",
              serverError.overlap
                ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                : "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200",
            )}
          >
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{serverError.message}</p>
              {serverError.overlap && <p className="mt-1 text-xs">{t("cr_err_overlap_hint")}</p>}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>{t("shipper")} *</Label>
            <Select value={values.shipper_id} onValueChange={(v) => set("shipper_id", v)} disabled={isEdit}>
              <SelectTrigger className={fieldCls("shipper_id")}>
                <SelectValue placeholder={t("select_shipper")} />
              </SelectTrigger>
              <SelectContent>
                {shippers.map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {err("shipper_id")}
          </div>
          <div className="space-y-1.5">
            <Label>{t("transporter")}</Label>
            <Select
              value={values.transporter_id || NONE}
              onValueChange={(v) => set("transporter_id", v === NONE ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t("any_transporter")}</SelectItem>
                {transporters.map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-zinc-500">{t("cr_transporter_hint")}</p>
          </div>

          <div className="space-y-1.5">
            <Label>{t("origin")} *</Label>
            <Select value={values.origin} onValueChange={(v) => set("origin", v as ContractRateFormValues["origin"])} disabled={isEdit}>
              <SelectTrigger className={fieldCls("origin")}>
                <SelectValue placeholder={t("select_location")} />
              </SelectTrigger>
              <SelectContent>
                {LOCATIONS.map((l) => (
                  <SelectItem key={l} value={l}>
                    {locationLabel(t, l)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {err("origin")}
          </div>
          <div className="space-y-1.5">
            <Label>{t("destination")} *</Label>
            <Select value={values.destination} onValueChange={(v) => set("destination", v as ContractRateFormValues["destination"])} disabled={isEdit}>
              <SelectTrigger className={fieldCls("destination")}>
                <SelectValue placeholder={t("select_location")} />
              </SelectTrigger>
              <SelectContent>
                {LOCATIONS.map((l) => (
                  <SelectItem key={l} value={l}>
                    {locationLabel(t, l)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {err("destination")}
          </div>

          <div className="space-y-1.5">
            <Label>{t("container_size")} *</Label>
            <Select value={values.container_size} onValueChange={(v) => set("container_size", v as ContractRateFormValues["container_size"])} disabled={isEdit}>
              <SelectTrigger className={fieldCls("container_size")}>
                <SelectValue placeholder={t("select_size")} />
              </SelectTrigger>
              <SelectContent>
                {CONTAINER_SIZES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {sizeLabel(t, s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {err("container_size")}
          </div>
          <div className="space-y-1.5">
            <Label>{t("status")}</Label>
            <Select value={values.status} onValueChange={(v) => set("status", v as ContractRateFormValues["status"])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONTRACT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`cr_status_${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cr-price">{t("price")} *</Label>
            <div className="flex gap-2">
              <Input
                id="cr-price"
                type="number"
                min={0}
                step="0.01"
                value={values.price}
                onChange={(e) => set("price", e.target.value)}
                className={cn("flex-1", fieldCls("price"))}
              />
              <Input
                aria-label={t("currency")}
                maxLength={3}
                value={values.currency}
                onChange={(e) => set("currency", e.target.value.toUpperCase())}
                className={cn("w-20 uppercase", fieldCls("currency"))}
              />
            </div>
            {err("price")}
            {err("currency")}
          </div>
          <div className="space-y-1.5">
            <Label>{t("price_unit")}</Label>
            <Select value={values.price_unit} onValueChange={(v) => set("price_unit", v as ContractRateFormValues["price_unit"])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRICE_UNITS.map((u) => (
                  <SelectItem key={u} value={u}>
                    {t(`price_unit_${u}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cr-from">{t("valid_from")} *</Label>
            <Input
              id="cr-from"
              type="date"
              value={values.valid_from}
              onChange={(e) => set("valid_from", e.target.value)}
              className={fieldCls("valid_from")}
            />
            {err("valid_from")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cr-to">{t("valid_to")}</Label>
            <Input
              id="cr-to"
              type="date"
              min={values.valid_from || undefined}
              value={values.valid_to}
              onChange={(e) => set("valid_to", e.target.value)}
              className={fieldCls("valid_to")}
            />
            {err("valid_to")}
            <p className="text-[11px] text-zinc-500">{t("cr_valid_to_hint")}</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cr-volume">{t("monthly_volume_commitment")}</Label>
            <Input
              id="cr-volume"
              type="number"
              min={1}
              step={1}
              value={values.monthly_volume_commitment}
              onChange={(e) => set("monthly_volume_commitment", e.target.value)}
              className={fieldCls("monthly_volume_commitment")}
            />
            {err("monthly_volume_commitment")}
            <p className="text-[11px] text-zinc-500">{t("cr_volume_hint")}</p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="cr-notes">{t("note")}</Label>
            <textarea
              id="cr-notes"
              rows={3}
              maxLength={1000}
              value={values.notes}
              onChange={(e) => set("notes", e.target.value)}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
            {err("notes")}
          </div>
        </div>

        {isEdit && <p className="text-xs text-zinc-500">{t("cr_edit_fixed_fields")}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            {t("cancel")}
          </Button>
          <Button
            onClick={submit}
            disabled={pending}
            className="bg-brand-primary hover:bg-brand-primary/90 text-white"
          >
            {pending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            {isEdit ? t("save") : t("cr_create_button")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

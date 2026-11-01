"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSaveGeofence } from "../../server/hooks";
import {
  GEOFENCE_TYPES,
  type Geofence,
  type GeofenceCreatePayload,
  type GeofenceType,
  type GeofenceUpdatePayload,
  type LatLng,
} from "../../server/types";
import { Field, InfoNote, Textarea } from "./shared";

type Shape = "circle" | "polygon";

type FormState = {
  name: string;
  code: string;
  type: GeofenceType;
  shape: Shape;
  latitude: string;
  longitude: string;
  radius_m: string;
  polygon: string;
  organization_id: string;
  active: boolean;
  is_approximate: boolean;
  notes: string;
};

function initialState(g?: Geofence | null): FormState {
  return {
    name: g?.name ?? "",
    code: g?.code ?? "",
    type: g?.type ?? "checkpoint",
    shape: g?.polygon && g.polygon.length >= 3 ? "polygon" : "circle",
    latitude: g ? String(g.latitude) : "",
    longitude: g ? String(g.longitude) : "",
    radius_m: g?.radius_m ? String(g.radius_m) : "",
    polygon: g?.polygon?.map((p) => `${p.latitude}, ${p.longitude}`).join("\n") ?? "",
    organization_id: g?.organization_id ? String(g.organization_id) : "",
    active: g?.active ?? true,
    is_approximate: g?.is_approximate ?? false,
    notes: g?.notes ?? "",
  };
}

/** Parses "lat, lng" lines into points; returns null on any bad line. */
function parsePolygon(text: string): LatLng[] | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: LatLng[] = [];
  for (const line of lines) {
    const parts = line.split(/[,;\s]+/).filter(Boolean);
    if (parts.length !== 2) return null;
    const lat = Number(parts[0]);
    const lng = Number(parts[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    out.push({ latitude: lat, longitude: lng });
  }
  return out;
}

export function GeofenceFormDialog({
  open,
  onOpenChange,
  geofence,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  geofence?: Geofence | null;
}) {
  // Remount the inner form whenever the dialog opens for a different record
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {open && (
          <GeofenceForm
            key={geofence?.id ?? "new"}
            geofence={geofence}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function GeofenceForm({
  geofence,
  onDone,
}: {
  geofence?: Geofence | null;
  onDone: () => void;
}) {
  const { t } = useTranslation("operations");
  const [form, setForm] = useState<FormState>(() => initialState(geofence));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSaveGeofence();
  const isEdit = !!geofence;

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const schema = z
    .object({
      name: z.string().trim().min(1, t("err_required")).max(255),
      code: z.string().trim().max(64),
      type: z.enum(GEOFENCE_TYPES),
      shape: z.enum(["circle", "polygon"]),
      latitude: z.string(),
      longitude: z.string(),
      radius_m: z.string(),
      polygon: z.string(),
      organization_id: z.string(),
      notes: z.string().max(500, t("err_too_long")),
    })
    .superRefine((v, ctx) => {
      const lat = Number(v.latitude);
      const lng = Number(v.longitude);
      const r = Number(v.radius_m);
      if (v.shape === "circle") {
        if (!v.latitude.trim() || !Number.isFinite(lat) || lat < -90 || lat > 90)
          ctx.addIssue({ code: "custom", path: ["latitude"], message: t("err_latitude") });
        if (!v.longitude.trim() || !Number.isFinite(lng) || lng < -180 || lng > 180)
          ctx.addIssue({ code: "custom", path: ["longitude"], message: t("err_longitude") });
        if (!Number.isInteger(r) || r <= 0 || r > 100000)
          ctx.addIssue({ code: "custom", path: ["radius_m"], message: t("err_radius") });
      } else {
        const pts = parsePolygon(v.polygon);
        if (!pts || pts.length < 3)
          ctx.addIssue({ code: "custom", path: ["polygon"], message: t("err_polygon") });
        if (v.radius_m.trim() && (!Number.isInteger(r) || r <= 0 || r > 100000))
          ctx.addIssue({ code: "custom", path: ["radius_m"], message: t("err_radius") });
      }
      if (v.organization_id.trim()) {
        const o = Number(v.organization_id);
        if (!Number.isInteger(o) || o <= 0)
          ctx.addIssue({ code: "custom", path: ["organization_id"], message: t("err_integer") });
      }
    });

  const submit = () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? "form");
        if (!errs[k]) errs[k] = issue.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});

    const base = {
      name: form.name.trim(),
      code: form.code.trim() || null,
      type: form.type,
      organization_id: form.organization_id.trim() ? Number(form.organization_id) : null,
      active: form.active,
      is_approximate: form.is_approximate,
      notes: form.notes.trim() || null,
    };

    let payload: GeofenceCreatePayload | GeofenceUpdatePayload;
    if (form.shape === "circle") {
      payload = {
        ...base,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        radius_m: Number(form.radius_m),
        ...(isEdit && geofence?.polygon?.length ? { clear_polygon: true } : {}),
      };
    } else {
      payload = {
        ...base,
        polygon: parsePolygon(form.polygon) ?? [],
        ...(form.radius_m.trim() ? { radius_m: Number(form.radius_m) } : {}),
      };
    }

    save.mutate({ id: geofence?.id, payload }, { onSuccess: onDone });
  };

  const err = (k: string) =>
    errors[k] ? <span className="text-xs text-destructive">{errors[k]}</span> : null;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? t("edit_geofence") : t("create_geofence")}</DialogTitle>
        <DialogDescription>{t("geofence_form_help")}</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("name")}>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
          {err("name")}
        </Field>
        <Field label={t("code_optional")}>
          <Input
            value={form.code}
            placeholder="MODJO_DRY_PORT"
            onChange={(e) => set("code", e.target.value)}
          />
          {err("code")}
        </Field>
        <Field label={t("type")}>
          <Select value={form.type} onValueChange={(v) => set("type", v as GeofenceType)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {GEOFENCE_TYPES.map((gt) => (
                <SelectItem key={gt} value={gt}>
                  {t(`geofence_type_${gt}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("shape")}>
          <Select value={form.shape} onValueChange={(v) => set("shape", v as Shape)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="circle">{t("shape_circle")}</SelectItem>
              <SelectItem value="polygon">{t("shape_polygon")}</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        {form.shape === "circle" ? (
          <>
            <Field label={t("latitude")}>
              <Input
                inputMode="decimal"
                value={form.latitude}
                placeholder="8.6050"
                onChange={(e) => set("latitude", e.target.value)}
              />
              {err("latitude")}
            </Field>
            <Field label={t("longitude")}>
              <Input
                inputMode="decimal"
                value={form.longitude}
                placeholder="39.1150"
                onChange={(e) => set("longitude", e.target.value)}
              />
              {err("longitude")}
            </Field>
            <Field label={t("radius_m")}>
              <Input
                inputMode="numeric"
                value={form.radius_m}
                placeholder="2500"
                onChange={(e) => set("radius_m", e.target.value)}
              />
              {err("radius_m")}
            </Field>
          </>
        ) : (
          <>
            <Field label={t("polygon_points")} className="sm:col-span-2">
              <Textarea
                rows={6}
                className="font-mono"
                value={form.polygon}
                placeholder={"8.61, 39.10\n8.61, 39.13\n8.59, 39.13\n8.59, 39.10"}
                onChange={(e) => set("polygon", e.target.value)}
              />
              <span className="text-xs font-normal text-muted-foreground">
                {t("polygon_points_help")}
              </span>
              {err("polygon")}
            </Field>
            <Field label={t("radius_m_optional")}>
              <Input
                inputMode="numeric"
                value={form.radius_m}
                onChange={(e) => set("radius_m", e.target.value)}
              />
              {err("radius_m")}
            </Field>
          </>
        )}

        <Field label={t("organization_id_optional")}>
          <Input
            inputMode="numeric"
            value={form.organization_id}
            onChange={(e) => set("organization_id", e.target.value)}
          />
          <span className="text-xs font-normal text-muted-foreground">
            {t("organization_id_help")}
          </span>
          {err("organization_id")}
        </Field>

        <Field label={t("notes")} className="sm:col-span-2">
          <Textarea
            rows={2}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
          {err("notes")}
        </Field>

        <div className="flex flex-wrap gap-6 sm:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={form.active}
              onCheckedChange={(c) => set("active", c === true)}
            />
            {t("active")}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={form.is_approximate}
              onCheckedChange={(c) => set("is_approximate", c === true)}
            />
            {t("approximate")}
          </label>
        </div>

        {form.is_approximate && (
          <InfoNote tone="warning" className="sm:col-span-2">
            {t("approximate_help")}
          </InfoNote>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onDone} disabled={save.isPending}>
          {t("cancel")}
        </Button>
        <Button onClick={submit} disabled={save.isPending}>
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("save")}
        </Button>
      </DialogFooter>
    </>
  );
}

"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ExternalLink, FileText, Loader2, Paperclip, Upload } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DetailRow,
  ErrorState,
  Field,
  LoadingRows,
  Pill,
  Textarea,
  formatDateTime,
  formatMoney,
  osmLink,
  severityTone,
} from "../../../operations/ui/components/shared";
import {
  useClaims,
  useIncident,
  useIncidentAttachments,
  useUpdateIncident,
  useUploadIncidentAttachment,
} from "../../server/hooks";
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  type Claim,
  type Incident,
  type IncidentAttachment,
  type IncidentSeverity,
  type IncidentStatus,
  type IncidentUpdatePayload,
} from "../../server/types";
import { ClaimStatusPill, IncidentStatusPill, Timeline, type TimelineEntry } from "./claim-shared";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.tif,.tiff,application/pdf,image/jpeg,image/png,image/tiff";

export function IncidentDetailSheet({
  incidentId,
  onClose,
  onOpenClaim,
  orgNames,
}: {
  incidentId: number | null;
  onClose: () => void;
  onOpenClaim: (id: number) => void;
  orgNames: Map<number, string>;
}) {
  const { t } = useTranslation("claims");
  const incident = useIncident(incidentId);
  return (
    <Sheet open={!!incidentId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>
            {t("incident_n", { id: incidentId ?? "" })}
            {incident.data?.title ? ` — ${incident.data.title}` : ""}
          </SheetTitle>
          <SheetDescription>{t("incident_detail_help")}</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {incident.isLoading ? (
            <LoadingRows rows={6} />
          ) : incident.error ? (
            <ErrorState error={incident.error} onRetry={() => incident.refetch()} />
          ) : incident.data ? (
            <IncidentBody
              key={incident.data.updated_at}
              incident={incident.data}
              onOpenClaim={onOpenClaim}
              orgNames={orgNames}
            />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function IncidentBody({
  incident,
  onOpenClaim,
  orgNames,
}: {
  incident: Incident;
  onOpenClaim: (id: number) => void;
  orgNames: Map<number, string>;
}) {
  const { t } = useTranslation("claims");
  const { t: to } = useTranslation("operations");
  const claims = useClaims({ page: 1, per_page: 50, incident_id: incident.id });
  const org = (id: number | null) => (id ? orgNames.get(id) ?? `#${id}` : "—");

  const timeline: TimelineEntry[] = [
    { at: incident.occurred_at, label: t("tl_occurred"), detail: incident.description, tone: "orange" },
    {
      at: incident.created_at,
      label: t("tl_reported", { role: t(`role_${incident.reported_by_role}`, { defaultValue: incident.reported_by_role }) }),
      detail: incident.truck_alert_id ? t("tl_from_alert", { id: incident.truck_alert_id }) : null,
      tone: "blue",
    },
  ];
  if (incident.resolved_at)
    timeline.push({ at: incident.resolved_at, label: t("tl_resolved"), detail: incident.resolution_note, tone: "green" });
  if (incident.closed_at) timeline.push({ at: incident.closed_at, label: t("tl_closed"), tone: "gray" });
  for (const c of claims.data?.items ?? []) {
    timeline.push(...claimTimeline(c, (k, o) => String(t(k, o ?? {}))));
  }

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-2 flex flex-wrap gap-1.5">
          <IncidentStatusPill status={incident.status} />
          <Pill tone={severityTone(incident.severity)}>{to(`severity_${incident.severity}`)}</Pill>
          <Pill tone="blue">{t(`incident_type_${incident.type}`)}</Pill>
        </div>
        <div className="divide-y">
          <DetailRow label={t("shipment")}>
            <Link href={`/dashboard/cs/assign-transporter/${incident.ship_id}`} className="text-primary hover:underline">
              {to("ship_n", { id: incident.ship_id })}
            </Link>
            {incident.ship_item_id ? ` · ${to("item_n", { id: incident.ship_item_id })}` : ""}
            {incident.container_id ? ` · ${t("container_n", { id: incident.container_id })}` : ""}
          </DetailRow>
          <DetailRow label={t("shipper")}>{org(incident.shipper_organization_id)}</DetailRow>
          <DetailRow label={t("transporter")}>{org(incident.transporter_organization_id)}</DetailRow>
          {(incident.truck_id || incident.driver_id) && (
            <DetailRow label={t("truck_driver")}>
              {incident.truck_id ? to("truck_n", { id: incident.truck_id }) : "—"}
              {incident.driver_id ? ` · ${to("driver_n", { id: incident.driver_id })}` : ""}
            </DetailRow>
          )}
          <DetailRow label={t("occurred_at")}>{formatDateTime(incident.occurred_at)}</DetailRow>
          <DetailRow label={t("location")}>
            {incident.location_description ?? ""}
            {incident.latitude !== null && incident.longitude !== null && (
              <a
                href={osmLink(incident.latitude, incident.longitude, 14)}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 inline-flex items-center gap-1 text-primary hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                {incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)}
              </a>
            )}
            {!incident.location_description && incident.latitude === null ? "—" : null}
          </DetailRow>
          {incident.description && (
            <DetailRow label={t("description")}>
              <span className="whitespace-pre-line">{incident.description}</span>
            </DetailRow>
          )}
          {incident.resolution_note && (
            <DetailRow label={t("resolution_note")}>
              <span className="whitespace-pre-line">{incident.resolution_note}</span>
            </DetailRow>
          )}
        </div>
      </section>

      <StatusForm incident={incident} />

      <Attachments incidentId={incident.id} />

      <section className="space-y-2">
        <h3 className="font-semibold">{t("related_claims")}</h3>
        {claims.isLoading ? (
          <LoadingRows rows={2} />
        ) : (claims.data?.items ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("no_related_claims")}</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {(claims.data?.items ?? []).map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onOpenClaim(c.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted/50"
                >
                  <span className="font-mono font-medium">{c.claim_number}</span>
                  <span className="text-muted-foreground">{t(`claim_type_${c.claim_type}`)}</span>
                  <span>{formatMoney(c.claimed_amount, c.currency)}</span>
                  <ClaimStatusPill status={c.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold">{t("timeline")}</h3>
        <Timeline entries={timeline} />
      </section>
    </div>
  );
}

function claimTimeline(c: Claim, t: (k: string, o?: Record<string, unknown>) => string): TimelineEntry[] {
  const out: TimelineEntry[] = [];
  const n = c.claim_number;
  if (c.submitted_at)
    out.push({
      at: c.submitted_at,
      label: t("tl_claim_submitted", { number: n }),
      detail: formatMoney(c.claimed_amount, c.currency),
      tone: "amber",
    });
  if (c.review_started_at) out.push({ at: c.review_started_at, label: t("tl_claim_review", { number: n }), tone: "blue" });
  if (c.decided_at)
    out.push({
      at: c.decided_at,
      label:
        c.status === "rejected"
          ? t("tl_claim_rejected", { number: n })
          : t("tl_claim_approved", { number: n }),
      detail:
        c.status === "rejected"
          ? c.decision_note
          : `${formatMoney(c.approved_amount, c.currency)}${c.decision_note ? `\n${c.decision_note}` : ""}`,
      tone: c.status === "rejected" ? "red" : "green",
    });
  if (c.deduction_applied_at)
    out.push({
      at: c.deduction_applied_at,
      label: t("tl_deduction_applied", { number: n }),
      detail: formatMoney(c.deduction_amount, c.currency),
      tone: "orange",
    });
  if (c.settled_at)
    out.push({
      at: c.settled_at,
      label: t("tl_claim_settled", { number: n }),
      detail: c.settlement_reference,
      tone: "violet",
    });
  return out;
}

function StatusForm({ incident }: { incident: Incident }) {
  const { t } = useTranslation("claims");
  const { t: to } = useTranslation("operations");
  const [status, setStatus] = useState<IncidentStatus>(incident.status);
  const [severity, setSeverity] = useState<IncidentSeverity>(incident.severity);
  const [note, setNote] = useState(incident.resolution_note ?? "");
  const update = useUpdateIncident();

  const dirty =
    status !== incident.status ||
    severity !== incident.severity ||
    (note.trim() || null) !== (incident.resolution_note ?? null);

  const submit = () => {
    const payload: IncidentUpdatePayload = {};
    if (status !== incident.status) payload.status = status;
    if (severity !== incident.severity) payload.severity = severity;
    if ((note.trim() || null) !== (incident.resolution_note ?? null)) payload.resolution_note = note.trim() || null;
    update.mutate({ id: incident.id, payload });
  };

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h3 className="font-semibold">{t("update_incident")}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("status")}>
          <Select value={status} onValueChange={(v) => setStatus(v as IncidentStatus)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {INCIDENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`incident_status_${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("severity")}>
          <Select value={severity} onValueChange={(v) => setSeverity(v as IncidentSeverity)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {INCIDENT_SEVERITIES.map((s) => (
                <SelectItem key={s} value={s}>
                  {to(`severity_${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("resolution_note")} className="sm:col-span-2">
          <Textarea value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      {incident.status === "closed" && status !== "closed" && (
        <p className="text-xs text-amber-700 dark:text-amber-300">{t("reopen_hint")}</p>
      )}
      <div className="flex justify-end">
        <Button size="sm" onClick={submit} disabled={!dirty || update.isPending}>
          {update.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("save_changes")}
        </Button>
      </div>
    </section>
  );
}

function isImage(a: IncidentAttachment) {
  const ext = a.file_ext?.toLowerCase().replace(".", "");
  return (
    (a.content_type?.startsWith("image/") && !a.content_type.includes("tiff")) ||
    ["jpg", "jpeg", "png"].includes(ext)
  );
}

function Attachments({ incidentId }: { incidentId: number }) {
  const { t } = useTranslation("claims");
  const list = useIncidentAttachments(incidentId);
  const upload = useUploadIncidentAttachment();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const items = list.data?.items ?? [];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">
          <Paperclip className="mr-1 inline h-4 w-4" />
          {t("attachments")} {items.length ? `(${items.length})` : ""}
        </h3>
      </div>
      {list.isLoading ? (
        <LoadingRows rows={2} />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("no_attachments")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((a) => (
            <a
              key={a.id}
              href={a.presigned_url ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="group overflow-hidden rounded-lg border bg-muted/30 hover:border-primary/50"
              aria-disabled={!a.presigned_url}
            >
              {a.presigned_url && isImage(a) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.presigned_url} alt={a.description ?? a.file_name ?? ""} className="h-28 w-full object-cover" />
              ) : (
                <div className="flex h-28 items-center justify-center">
                  <FileText className="h-10 w-10 text-muted-foreground" />
                </div>
              )}
              <div className="p-2 text-xs">
                <div className="truncate font-medium">{a.file_name ?? `${a.id}.${a.file_ext}`}</div>
                {a.description && <div className="truncate text-muted-foreground">{a.description}</div>}
                <div className="text-muted-foreground">{formatDateTime(a.created_at)}</div>
                {!a.presigned_url && <div className="text-destructive">{t("preview_unavailable")}</div>}
              </div>
            </a>
          ))}
        </div>
      )}

      <div className="grid gap-2 rounded-lg border border-dashed p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label={t("file")}>
          <Input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="h-9"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFileError(f && f.size > MAX_UPLOAD_BYTES ? t("file_too_large") : null);
              setFile(f);
            }}
          />
          {fileError && <span className="text-xs text-destructive">{fileError}</span>}
        </Field>
        <Field label={t("description_optional")}>
          <Input className="h-9" value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Button
          size="sm"
          className="h-9"
          disabled={!file || !!fileError || upload.isPending}
          onClick={() =>
            file &&
            upload.mutate(
              { id: incidentId, file, description: description.trim() || undefined },
              {
                onSuccess: () => {
                  setFile(null);
                  setDescription("");
                  if (fileRef.current) fileRef.current.value = "";
                },
              },
            )
          }
        >
          {upload.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {t("upload")}
        </Button>
      </div>
    </section>
  );
}

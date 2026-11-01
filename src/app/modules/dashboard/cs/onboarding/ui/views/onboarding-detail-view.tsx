"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  MessageSquareWarning,
  RefreshCw,
  ShieldAlert,
  User,
  XCircle,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { useUpdateDocumentStatus } from "@/app/modules/dashboard/cs/documents/hooks/use-update-document-status";
import { RejectDocumentModal } from "@/app/modules/dashboard/cs/documents/ui/components/reject-document-modal";

import {
  useApproveOnboarding,
  useOnboardingDetail,
  useRejectOnboarding,
  useRequestOnboardingChanges,
} from "../../hooks/use-onboarding";
import { REVIEWABLE_STATUSES, type OnboardingDetail, type ReviewDocument } from "../../server/types";
import {
  DocumentStatusBadge,
  OnboardingStatusBadge,
  RequiredDocStateBadge,
  formatDateTime,
  useDocumentTypeLabel,
} from "../components/onboarding-shared";
import { RejectApplicationDialog } from "../components/reject-application-dialog";
import { RequestChangesDialog } from "../components/request-changes-dialog";

const IMAGE_EXTS = ["png", "jpg", "jpeg", "gif", "webp"];

function isImage(ext: string | null) {
  return !!ext && IMAGE_EXTS.includes(ext.replace(/^\./, "").toLowerCase());
}

function InfoRow({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={`text-sm text-zinc-900 dark:text-zinc-100 break-words ${mono ? "font-mono" : ""}`}>
        {value || "—"}
      </p>
    </div>
  );
}

export default function OnboardingDetailView({ orgId }: { orgId: number }) {
  const { t, i18n } = useTranslation("onboarding");
  const docLabel = useDocumentTypeLabel();
  const { data, isLoading, isError, refetch, isFetching } = useOnboardingDetail(orgId);

  const approve = useApproveOnboarding(orgId);
  const reject = useRejectOnboarding(orgId);
  const requestChanges = useRequestOnboardingChanges(orgId);
  const updateDoc = useUpdateDocumentStatus();

  const [rejectOpen, setRejectOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [changesPreselect, setChangesPreselect] = useState<number[]>([]);
  const [rejectDoc, setRejectDoc] = useState<ReviewDocument | null>(null);

  const errorMessage = (err: unknown) => {
    if (err instanceof ApiError) {
      if (err.code === "REQUIRED_DOCUMENTS_NOT_APPROVED") return t("error_required_docs");
      return err.message || t("action_failed");
    }
    return t("action_failed");
  };

  if (isLoading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-6 space-y-4">
        <BackLink />
        <Alert variant="destructive">
          <AlertDescription>{t("detail_load_failed")}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const name = data.organization.name || `#${data.organization.id}`;
  const reviewable = REVIEWABLE_STATUSES.includes(data.status);
  const approveBlockers = getApproveBlockers(data, t, docLabel);
  const busy = approve.isPending || reject.isPending || requestChanges.isPending;

  const onApprove = () =>
    approve.mutate(undefined, {
      onSuccess: () => toast.success(t("approved_toast", { name })),
      onError: (err) => toast.error(errorMessage(err)),
    });

  const onReject = (reason: string) =>
    reject.mutate(reason, {
      onSuccess: () => {
        toast.success(t("rejected_toast", { name }));
        setRejectOpen(false);
      },
      onError: (err) => toast.error(errorMessage(err)),
    });

  const onRequestChanges = (reason: string, documentRejections: { document_id: number; reason: string }[]) =>
    requestChanges.mutate(
      { reason, documentRejections },
      {
        onSuccess: () => {
          toast.success(t("changes_requested_toast", { name }));
          setChangesOpen(false);
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );

  const openChanges = (preselect: number[] = []) => {
    setChangesPreselect(preselect);
    setChangesOpen(true);
  };

  const approveDocument = (doc: ReviewDocument) =>
    updateDoc.mutate({ documentId: doc.id, status: "approved" }, { onSettled: () => refetch() });

  const rejectDocument = (reason: string) => {
    if (!rejectDoc) return;
    updateDoc.mutate(
      { documentId: rejectDoc.id, status: "in_active", rejectionReason: reason || undefined },
      {
        onSuccess: () => setRejectDoc(null),
        onSettled: () => refetch(),
      },
    );
  };

  return (
    <div className="space-y-6 p-6">
      <BackLink />

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">{name}</h1>
            <OnboardingStatusBadge status={data.status} />
          </div>
          <p className="text-sm text-zinc-500">
            {t(`org_type_${data.organization.type}`, { defaultValue: data.organization.type })}
            {" · "}
            {t("submitted_at_label")}: {formatDateTime(data.submitted_at, i18n.language)}
            {data.submission_count > 1 && ` · ${t("resubmission_count", { count: data.submission_count })}`}
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-2 lg:items-end">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              {t("refresh")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-amber-300 text-amber-700 hover:bg-amber-50"
              disabled={!reviewable || busy}
              onClick={() => openChanges()}
            >
              <MessageSquareWarning className="mr-2 h-4 w-4" />
              {t("request_changes_button")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-rose-300 text-rose-700 hover:bg-rose-50"
              disabled={!reviewable || busy}
              onClick={() => setRejectOpen(true)}
            >
              <XCircle className="mr-2 h-4 w-4" />
              {t("reject_button")}
            </Button>
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-600/90 text-white"
              disabled={approveBlockers.length > 0 || busy}
              onClick={onApprove}
            >
              {approve.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              {t("approve_button")}
            </Button>
          </div>
          {approveBlockers.length > 0 && data.status !== "approved" && (
            <div className="max-w-md rounded-md bg-zinc-50 dark:bg-zinc-900 p-2 text-xs text-zinc-600 dark:text-zinc-400">
              <p className="font-medium">{t("approve_disabled_title")}</p>
              <ul className="list-disc pl-4">
                {approveBlockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {data.review_reason && (
        <Alert className="border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
          <MessageSquareWarning className="h-4 w-4" />
          <AlertDescription>
            <span className="font-medium">{t("last_review_reason")}:</span> {data.review_reason}
          </AlertDescription>
        </Alert>
      )}

      {/* Duplicates */}
      {data.duplicates.length > 0 && (
        <Card className="border-rose-200 dark:border-rose-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-rose-700 dark:text-rose-400">
              <ShieldAlert className="h-5 w-5" />
              {t("duplicates_title", { count: data.duplicates.length })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">{t("duplicates_description")}</p>
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data.duplicates.map((d, i) => (
                <li key={`${d.field}-${d.organization_id}-${i}`} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <span className="rounded bg-rose-100 dark:bg-rose-950/50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {t(`duplicate_field_${d.field}`, { defaultValue: d.field })}
                  </span>
                  <span className="font-mono text-xs">{d.value}</span>
                  <span className="text-zinc-400">→</span>
                  <Link
                    href={d.onboarding_status ? `/dashboard/cs/onboarding/${d.organization_id}` : `/dashboard/cs/organizations/${d.organization_id}`}
                    className="font-medium hover:underline hover:text-brand-primary"
                  >
                    {d.organization_name || `#${d.organization_id}`}
                  </Link>
                  {d.organization_type && (
                    <span className="text-xs text-zinc-500">
                      {t(`org_type_${d.organization_type}`, { defaultValue: d.organization_type })}
                    </span>
                  )}
                  {d.onboarding_status ? (
                    <OnboardingStatusBadge status={d.onboarding_status} />
                  ) : (
                    <span className="text-xs text-zinc-500">{t("duplicate_cs_created")}</span>
                  )}
                  <span className="text-xs text-zinc-400">
                    {t(d.matched_on === "user" ? "duplicate_matched_user" : "duplicate_matched_org")}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Organization */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="h-5 w-5 text-zinc-500" />
              {t("section_organization")}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <InfoRow label={t("field_tin")} value={data.tin} mono />
            <InfoRow label={t("field_trade_licence")} value={data.trade_licence_number} mono />
            <InfoRow label={t("field_email")} value={data.organization.email} />
            <InfoRow label={t("field_phone")} value={data.organization.phone} />
            <InfoRow label={t("field_signed_up")} value={formatDateTime(data.created_at, i18n.language)} />
            <InfoRow label={t("field_email_verified")} value={formatDateTime(data.email_verified_at, i18n.language)} />
            <InfoRow label={t("field_reviewed")} value={formatDateTime(data.reviewed_at, i18n.language)} />
            <InfoRow label={t("field_approved")} value={formatDateTime(data.approved_at, i18n.language)} />
            <InfoRow label={t("field_signup_ip")} value={data.signup_ip} mono />
          </CardContent>
        </Card>

        {/* Owner and users */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-5 w-5 text-zinc-500" />
              {t("section_owner")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.owner ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <InfoRow
                  label={t("field_name")}
                  value={[data.owner.first_name, data.owner.last_name].filter(Boolean).join(" ") || data.owner.username}
                />
                <InfoRow label={t("field_email")} value={data.owner.email} />
                <InfoRow label={t("field_phone")} value={data.owner.phone} />
                <InfoRow label={t("field_username")} value={data.owner.username} />
              </div>
            ) : (
              <p className="text-sm text-zinc-500">{t("no_owner")}</p>
            )}
            {data.users.length > 1 && (
              <div>
                <p className="mb-1 text-xs uppercase tracking-wide text-zinc-500">
                  {t("section_users", { count: data.users.length })}
                </p>
                <ul className="space-y-1 text-sm">
                  {data.users.map((u) => (
                    <li key={u.id} className="flex justify-between gap-2">
                      <span>{[u.first_name, u.last_name].filter(Boolean).join(" ") || u.username}</span>
                      <span className="text-zinc-500 truncate">{u.email}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Required documents checklist */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-5 w-5 text-zinc-500" />
              {t("section_required_documents")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {data.required_documents.map((rd) => (
                <li key={rd.document_type} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{docLabel(rd.document_type)}</span>
                    <RequiredDocStateBadge state={rd.state} />
                  </div>
                  {rd.rejection_reason && (
                    <p className="text-xs text-rose-600">
                      {t("rejection_reason")}: {rd.rejection_reason}
                    </p>
                  )}
                  {rd.expired_at && (
                    <p className="text-xs text-zinc-500">
                      {t("expires_at")}: {formatDateTime(rd.expired_at, i18n.language)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <div
              className={`mt-4 flex items-center gap-2 rounded-md p-2 text-xs ${
                data.all_required_approved
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
              }`}
            >
              {data.all_required_approved ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {data.all_required_approved ? t("all_required_approved") : t("not_all_required_approved")}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Uploaded documents */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-5 w-5 text-zinc-500" />
            {t("section_documents", { count: data.documents.length })}
          </CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/dashboard/cs/documents?organization_id=${data.organization.id}`}>
              <ExternalLink className="mr-2 h-4 w-4" />
              {t("open_in_document_management")}
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {data.documents.length === 0 ? (
            <p className="text-sm text-zinc-500">{t("no_documents_uploaded")}</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden"
                >
                  <div className="flex h-40 items-center justify-center bg-zinc-50 dark:bg-zinc-900">
                    {doc.presigned_url && isImage(doc.file_ext) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={doc.presigned_url}
                        alt={docLabel(doc.document_type)}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-zinc-400">
                        <FileText className="h-10 w-10" />
                        <span className="text-xs uppercase">{doc.file_ext?.replace(/^\./, "") || "—"}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{docLabel(doc.document_type)}</span>
                      <DocumentStatusBadge status={doc.status} />
                    </div>
                    <p className="text-xs text-zinc-500">
                      {t("uploaded_at")}: {formatDateTime(doc.created_at, i18n.language)}
                    </p>
                    {doc.expired_at && (
                      <p className="text-xs text-zinc-500">
                        {t("expires_at")}: {formatDateTime(doc.expired_at, i18n.language)}
                      </p>
                    )}
                    {doc.rejection_reason && (
                      <p className="text-xs text-rose-600">
                        {t("rejection_reason")}: {doc.rejection_reason}
                      </p>
                    )}
                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!doc.presigned_url}
                        onClick={() => doc.presigned_url && window.open(doc.presigned_url, "_blank", "noopener,noreferrer")}
                      >
                        <ExternalLink className="mr-1 h-3.5 w-3.5" />
                        {t("open_document")}
                      </Button>
                      {doc.status !== "approved" && (
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-600/90 text-white"
                          disabled={updateDoc.isPending}
                          onClick={() => approveDocument(doc)}
                        >
                          {t("approve_document")}
                        </Button>
                      )}
                      {doc.status !== "in_active" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-rose-300 text-rose-700 hover:bg-rose-50"
                          disabled={updateDoc.isPending}
                          onClick={() => setRejectDoc(doc)}
                        >
                          {t("reject_document")}
                        </Button>
                      )}
                      {doc.status !== "in_active" && reviewable && (
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => openChanges([doc.id])}>
                          {t("ask_reupload")}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <RejectApplicationDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        organizationName={name}
        isLoading={reject.isPending}
        onConfirm={onReject}
      />
      <RequestChangesDialog
        open={changesOpen}
        onOpenChange={setChangesOpen}
        documents={data.documents}
        initialSelected={changesPreselect}
        isLoading={requestChanges.isPending}
        onConfirm={onRequestChanges}
      />
      <RejectDocumentModal
        open={!!rejectDoc}
        onOpenChange={(open) => !open && setRejectDoc(null)}
        documentType={rejectDoc?.document_type}
        isLoading={updateDoc.isPending}
        onConfirm={rejectDocument}
      />
    </div>
  );
}

function BackLink() {
  const { t } = useTranslation("onboarding");
  return (
    <Link
      href="/dashboard/cs/onboarding"
      className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-brand-primary"
    >
      <ArrowLeft className="h-4 w-4" />
      {t("back_to_queue")}
    </Link>
  );
}

/** Reasons the Approve button is disabled (mirrors the backend checks). */
function getApproveBlockers(
  data: OnboardingDetail,
  t: (key: string, opts?: Record<string, unknown>) => string,
  docLabel: (type: string) => string,
): string[] {
  if (data.status === "approved") return [t("approve_already_approved")];
  const blockers: string[] = [];
  if (data.status !== "submitted") {
    blockers.push(t("approve_requires_submitted", { status: t(`status_${data.status}`) }));
  }
  if (!data.all_required_approved) {
    for (const rd of data.required_documents) {
      if (rd.state !== "approved") {
        blockers.push(
          t("approve_doc_not_approved", {
            document: docLabel(rd.document_type),
            state: t(`doc_state_${rd.state}`),
          }),
        );
      }
    }
    if (blockers.length === (data.status !== "submitted" ? 1 : 0)) {
      blockers.push(t("not_all_required_approved"));
    }
  }
  return blockers;
}

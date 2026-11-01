"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Hand,
  History,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Undo2,
  XCircle,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

import { draftFieldDefs, draftsEqual, fromDraft, toDraft, validateDraft, type Draft } from "../../lib/fields";
import { errorMessage, filtersFromSearch, filtersToParams, formatDateTime, isTypingTarget, queueHref, reviewHref } from "../../lib/format";
import {
  useApprove,
  useClaim,
  useCurrentUserId,
  useRecheck,
  useReject,
  useReverse,
  useVerificationDetail,
  useVerificationList,
} from "../../lib/hooks";
import { checksFromConflict, failedCodes } from "../../lib/normalize";
import type { CheckResult, ReasonPayload, VerificationDetail, VerificationItem } from "../../lib/types";
import { RiskBadge, SlaBadge, StatusBadge, useVerificationLabels } from "../components/badges";
import { ChecksList } from "../components/checks-list";
import { DeclaredFieldsForm } from "../components/declared-fields-form";
import { OverrideDialog, ReasonDialog, ShortcutsLegend } from "../components/decision-dialogs";
import { DocumentPreview } from "../components/document-preview";
import { RelatedData } from "../components/related-data";

/** First check code that maps to a rejection reason, to pre-select it in the reject dialog. */
function suggestReason(failed: string[]): string | undefined {
  const map: Record<string, string> = {
    expiry_valid: "expired",
    name_matches_org: "name_mismatch",
    name_matches_person: "name_mismatch",
    tin_matches_org: "number_mismatch",
    tin_format: "number_mismatch",
    plate_vin_match_truck: "number_mismatch",
    licence_unique: "duplicate",
    bl_unique: "duplicate",
    reference_unique: "duplicate",
    file_duplicate: "duplicate",
    containers_match_ship: "containers_mismatch",
    container_check_digit: "containers_mismatch",
    weights_match_ship: "containers_mismatch",
    amount_matches_payment: "amount_mismatch",
  };
  for (const code of failed) if (map[code]) return map[code];
  return undefined;
}

export default function VerificationReviewView() {
  const { t } = useTranslation("verification");
  const searchParams = useSearchParams();
  const idParam = Number(searchParams?.get("id"));
  const id = Number.isFinite(idParam) && idParam > 0 ? idParam : null;
  const filters = useMemo(() => filtersFromSearch(searchParams), [searchParams]);

  if (id === null) {
    return (
      <div className="space-y-4 p-4 md:p-6">
        <BackLink href={queueHref(filters)} />
        <Alert variant="destructive">
          <AlertDescription>{t("review_missing_id")}</AlertDescription>
        </Alert>
      </div>
    );
  }
  // Remount per item so drafts, dialogs and preview zoom reset on auto-advance.
  return <ReviewItem key={id} id={id} />;
}

function BackLink({ href }: { href: string }) {
  const { t } = useTranslation("verification");
  return (
    <Button asChild variant="ghost" size="sm" className="-ml-2">
      <Link href={href}>
        <ArrowLeft className="mr-1 h-4 w-4" />
        {t("back_to_queue")}
      </Link>
    </Button>
  );
}

function ReviewItem({ id }: { id: number }) {
  const { t, i18n } = useTranslation("verification");
  const labels = useVerificationLabels();
  const router = useRouter();
  const searchParams = useSearchParams();
  const filters = useMemo(() => filtersFromSearch(searchParams), [searchParams]);
  const backHref = queueHref(filters);

  const { data, isLoading, isError, error, refetch, isFetching } = useVerificationDetail(id);
  const meId = useCurrentUserId();

  // Same filters as the queue the reviewer came from, to find the next item.
  const listParams = useMemo(() => ({ ...filtersToParams(filters), page: 1, per_page: 50 }), [filters]);
  const { data: list } = useVerificationList(listParams, filters.tab !== "decided");

  const claim = useClaim(id);
  const approve = useApprove(id);
  const reject = useReject(id);
  const reverse = useReverse(id);
  const recheck = useRecheck(id);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [reverseOpen, setReverseOpen] = useState(false);
  const [override, setOverride] = useState<{ failing: CheckResult[]; advance: boolean } | null>(null);

  // Draft form state, initialised once per item from confirmed (else declared) fields.
  const initialValues = data ? (data.confirmed_fields ?? data.declared_fields ?? null) : null;
  const defs = useMemo(() => (data ? draftFieldDefs(data.doc_type, initialValues) : []), [data, initialValues]);
  const initialDraft = useMemo(() => toDraft(defs, initialValues), [defs, initialValues]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const currentDraft = draft ?? initialDraft;
  const dirty = draft !== null && !draftsEqual(draft, initialDraft);
  const fieldErrors = useMemo(() => validateDraft(defs, currentDraft), [defs, currentDraft]);
  const blockingErrors = Object.values(fieldErrors).filter((e) => e !== "err_field_required").length;

  const nextItem = useCallback((): VerificationItem | undefined => {
    const items = (list?.items ?? []).filter(
      (it) => it.id !== id && (filters.tab !== "queue" || it.status === "pending_review"),
    );
    const all = list?.items ?? [];
    const idx = all.findIndex((it) => it.id === id);
    if (idx >= 0) {
      const after = all.slice(idx + 1).find((it) => items.includes(it));
      if (after) return after;
    }
    return items[0];
  }, [list, id, filters.tab]);

  const goNext = useCallback(
    (afterDecision: boolean) => {
      const next = nextItem();
      if (next) router.push(reviewHref(next.id, filters));
      else {
        if (afterDecision) toast.success(t("queue_done"));
        else toast.info(t("no_next_item"));
        if (afterDecision) router.push(backHref);
      }
    },
    [nextItem, router, filters, t, backHref],
  );

  const busy = approve.isPending || reject.isPending || reverse.isPending || claim.isPending || recheck.isPending;
  const status = data?.status;
  const canDecide = status === "pending_review";
  const canReverse = status === "auto_approved";
  const assigneeId = data?.assigned_to_user_id ?? null;
  const claimedByMe = assigneeId !== null && meId !== null && assigneeId === meId;
  const claimedByOther = assigneeId !== null && !claimedByMe;
  const assigneeName = data?.assigned_to_name ?? data?.assignee_name ?? null;
  const failed = data ? failedCodes(data) : [];

  const doApprove = useCallback(
    (advance: boolean, opts: { override?: boolean; note?: string } = {}) => {
      if (!data || !canDecide || busy) return;
      if (dirty && blockingErrors > 0) {
        toast.error(t("fix_field_errors"));
        return;
      }
      const body = {
        ...(dirty ? { confirmed_fields: fromDraft(defs, currentDraft, initialValues) } : {}),
        ...(opts.note ? { note: opts.note } : {}),
        ...(opts.override ? { override: true } : {}),
      };
      approve.mutate(body, {
        onSuccess: () => {
          setOverride(null);
          toast.success(opts.override ? t("approved_override_toast") : t("approved_toast"));
          if (advance) goNext(true);
        },
        onError: (err) => {
          if (err instanceof ApiError && err.status === 409 && err.code === "CHECKS_FAILING") {
            const fromBody = checksFromConflict(err);
            const failing = fromBody.length ? fromBody : (data.checks ?? []).filter((c) => c.status === "fail");
            setOverride({ failing, advance });
            return;
          }
          toast.error(errorMessage(err, t));
        },
      });
    },
    [data, canDecide, busy, dirty, blockingErrors, defs, currentDraft, initialValues, approve, t, goNext],
  );

  const onReject = (payload: ReasonPayload) =>
    reject.mutate(payload, {
      onSuccess: () => {
        setRejectOpen(false);
        toast.success(t("rejected_toast"));
        goNext(true);
      },
      onError: (err) => toast.error(errorMessage(err, t)),
    });

  const onReverse = (payload: ReasonPayload) =>
    reverse.mutate(payload, {
      onSuccess: () => {
        setReverseOpen(false);
        toast.success(t("reversed_toast"));
        goNext(true);
      },
      onError: (err) => toast.error(errorMessage(err, t)),
    });

  const onClaimToggle = useCallback(() => {
    if (!data || !canDecide || claim.isPending) return;
    const doClaim = !claimedByMe;
    claim.mutate(doClaim, {
      onSuccess: () => toast.success(doClaim ? t("claimed_toast") : t("unclaimed_toast")),
      onError: (err) => toast.error(errorMessage(err, t)),
    });
  }, [data, canDecide, claim, claimedByMe, t]);

  const onRecheck = () =>
    recheck.mutate(undefined, {
      onSuccess: () => toast.success(t("recheck_toast")),
      onError: (err) => toast.error(errorMessage(err, t)),
    });

  // Keyboard shortcuts: A approve & next, R reject (or reverse), N next, C claim / unclaim.
  const handlers = useRef({ doApprove, goNext, onClaimToggle, canDecide, canReverse });
  useEffect(() => {
    handlers.current = { doApprove, goNext, onClaimToggle, canDecide, canReverse };
  });
  const dialogOpen = rejectOpen || reverseOpen || override !== null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dialogOpen || e.ctrlKey || e.metaKey || e.altKey || e.repeat || isTypingTarget(e.target)) return;
      const h = handlers.current;
      const key = e.key.toLowerCase();
      if (key === "a" && h.canDecide) {
        e.preventDefault();
        h.doApprove(true);
      } else if (key === "r") {
        if (h.canDecide) {
          e.preventDefault();
          setRejectOpen(true);
        } else if (h.canReverse) {
          e.preventDefault();
          setReverseOpen(true);
        }
      } else if (key === "n") {
        e.preventDefault();
        h.goNext(false);
      } else if (key === "c" && h.canDecide) {
        e.preventDefault();
        h.onClaimToggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogOpen]);

  if (isLoading) {
    return (
      <div className="grid gap-4 p-4 md:p-6 lg:grid-cols-2">
        <Skeleton className="h-[70vh] w-full rounded-xl" />
        <div className="space-y-3">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 p-4 md:p-6">
        <BackLink href={backHref} />
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {t("detail_load_failed")} {error ? `— ${errorMessage(error, t)}` : ""}
            </span>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const values = fromDraft(defs, currentDraft, initialValues);
  const hasDeclared = !!data.declared_fields && Object.keys(data.declared_fields).length > 0;
  const docTitle = labels.docType(data.doc_type);

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div className="space-y-1">
          <BackLink href={backHref} />
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight">
            {docTitle}
            <StatusBadge status={data.status} />
            <RiskBadge risk={data.risk_level} />
            {data.status === "pending_review" && <SlaBadge dueAt={data.due_at} />}
            {data.spot_check && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
                <Sparkles className="h-3 w-3" aria-hidden />
                {t("spot_check")}
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">
            {data.organization_name || (data.organization_id ? `#${data.organization_id}` : "—")}
            {" · "}
            {labels.subjectType(data.subject_type)} #{data.subject_id}
            {data.subject_link && (
              <>
                {" · "}
                {t(`link_kind_${data.subject_link.kind}`, { defaultValue: data.subject_link.kind })} #{data.subject_link.id}
              </>
            )}
            {data.proposed_decision && (
              <>
                {" · "}
                {t("proposed_label")}: {t(`proposed_${data.proposed_decision}`, { defaultValue: data.proposed_decision })}
              </>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {assigneeName || assigneeId ? (
              claimedByMe ? (
                t("claimed_by_you")
              ) : (
                t("claimed_by", { name: assigneeName ?? `#${assigneeId}` })
              )
            ) : (
              t("unassigned")
            )}
          </p>
        </div>

        <div className="flex flex-col gap-2 xl:items-end">
          <div className="flex flex-wrap gap-2">
            {canDecide && (
              <Button variant="outline" size="sm" onClick={onClaimToggle} disabled={claim.isPending}>
                {claim.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : claimedByMe ? <Undo2 className="mr-1 h-4 w-4" /> : <Hand className="mr-1 h-4 w-4" />}
                {claimedByMe ? t("unclaim_button") : claimedByOther ? t("take_over_button") : t("claim_button")}
              </Button>
            )}
            {data.status !== "superseded" && (
              <Button variant="outline" size="sm" onClick={onRecheck} disabled={busy}>
                <RefreshCw className={cn("mr-1 h-4 w-4", recheck.isPending && "animate-spin")} />
                {t("recheck_button")}
              </Button>
            )}
            {canReverse && (
              <Button variant="destructive" size="sm" onClick={() => setReverseOpen(true)} disabled={busy}>
                <RotateCcw className="mr-1 h-4 w-4" />
                {t("reverse_button")}
              </Button>
            )}
            {canDecide && (
              <>
                <Button variant="destructive" size="sm" onClick={() => setRejectOpen(true)} disabled={busy}>
                  <XCircle className="mr-1 h-4 w-4" />
                  {t("reject_button")}
                </Button>
                <Button variant="outline" size="sm" onClick={() => doApprove(false)} disabled={busy}>
                  <CheckCircle2 className="mr-1 h-4 w-4" />
                  {t("approve_button")}
                </Button>
                <Button size="sm" onClick={() => doApprove(true)} disabled={busy} className="bg-emerald-600 text-white hover:bg-emerald-700">
                  {approve.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-1 h-4 w-4" />}
                  {dirty ? t("approve_corrected_next_button") : t("approve_next_button")}
                </Button>
              </>
            )}
            {filters.tab !== "decided" && (
              <Button variant="ghost" size="sm" onClick={() => goNext(false)} disabled={busy}>
                {t("next_button")}
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}
          </div>
          <ShortcutsLegend />
        </div>
      </div>

      {claimedByOther && canDecide && (
        <Alert>
          <AlertDescription>{t("claimed_by_other_warning", { name: assigneeName ?? `#${assigneeId}` })}</AlertDescription>
        </Alert>
      )}
      {!canDecide && <DecisionSummary data={data} locale={i18n.language} />}

      {/* Body: preview left, review panel right */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)]">
          <DocumentPreview url={data.document_url} ext={data.file_ext} contentType={data.content_type} title={docTitle} />
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t("section_fields")}</CardTitle>
            </CardHeader>
            <CardContent>
              <DeclaredFieldsForm
                defs={defs}
                draft={currentDraft}
                initial={initialDraft}
                errors={fieldErrors}
                readOnly={!canDecide}
                hasDeclared={hasDeclared}
                onChange={(key, value) => setDraft((d) => ({ ...(d ?? initialDraft), [key]: value }))}
                onReset={() => setDraft(null)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
              <CardTitle className="text-base">{t("section_checks")}</CardTitle>
              <span className="text-xs text-muted-foreground">
                {data.checks_ran_at ? t("checks_ran_at", { date: formatDateTime(data.checks_ran_at, i18n.language) }) : null}
                {isFetching && <Loader2 className="ml-1 inline h-3 w-3 animate-spin" />}
              </span>
            </CardHeader>
            <CardContent>
              {dirty && <p className="mb-2 text-xs text-blue-700 dark:text-blue-300">{t("checks_rerun_on_approve")}</p>}
              <ChecksList checks={data.checks ?? []} ranAt={data.checks_ran_at ?? null} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t("section_related")}</CardTitle>
            </CardHeader>
            <CardContent>
              <RelatedData related={data.related} values={values} locale={i18n.language} />
            </CardContent>
          </Card>

          <HistoryCard data={data} locale={i18n.language} />
        </div>
      </div>

      <ReasonDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        mode="reject"
        isLoading={reject.isPending}
        suggestedReason={suggestReason(failed)}
        onConfirm={onReject}
      />
      <ReasonDialog open={reverseOpen} onOpenChange={setReverseOpen} mode="reverse" isLoading={reverse.isPending} onConfirm={onReverse} />
      <OverrideDialog
        open={override !== null}
        onOpenChange={(o) => {
          if (!o) setOverride(null);
        }}
        failing={override?.failing ?? []}
        isLoading={approve.isPending}
        onConfirm={(note) => doApprove(override?.advance ?? true, { override: true, note })}
      />
    </div>
  );
}

function DecisionSummary({ data, locale }: { data: VerificationDetail; locale: string }) {
  const { t } = useTranslation("verification");
  const labels = useVerificationLabels();
  if (!data.decided_at && !data.decision_source) return null;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        <span>
          <span className="text-muted-foreground">{t("decided_by")}: </span>
          {data.decision_source === "rule" ? t("source_rule") : data.decided_by_name || (data.decided_by_user_id ? `#${data.decided_by_user_id}` : "—")}
        </span>
        <span>
          <span className="text-muted-foreground">{t("decided_at")}: </span>
          {formatDateTime(data.decided_at, locale)}
        </span>
        {data.rejection_reason_code && (
          <span>
            <span className="text-muted-foreground">{t("reason_label")}: </span>
            {labels.reason(data.rejection_reason_code)}
          </span>
        )}
      </div>
      {data.decision_note && <p className="mt-1 text-muted-foreground">“{data.decision_note}”</p>}
    </div>
  );
}

function HistoryCard({ data, locale }: { data: VerificationDetail; locale: string }) {
  const { t } = useTranslation("verification");
  const history = data.history ?? [];
  if (history.length === 0) return null;
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <History className="h-4 w-4" />
          {t("section_history")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-2 border-l pl-4">
          {history.map((h, i) => {
            const action = h.action ?? h.event ?? "";
            const who = h.user_name ?? h.actor_name ?? (h.user_id ? `#${h.user_id}` : t("history_system"));
            return (
              <li key={i} className="text-sm">
                <p>
                  <span className="font-medium">{who}</span> · {t(`history_${action}`, { defaultValue: action.replace(/_/g, " ") })}
                </p>
                <p className="text-xs text-muted-foreground">{formatDateTime(h.at ?? h.created_at, locale)}</p>
                {h.note && <p className="text-xs text-zinc-600 dark:text-zinc-400">“{h.note}”</p>}
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}

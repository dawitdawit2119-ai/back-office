"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { CheckCircle2, Gavel, HandCoins, Loader2, Search, Star } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import {
  DetailRow,
  ErrorState,
  Field,
  InfoNote,
  LoadingRows,
  Pill,
  Textarea,
  formatDateTime,
  formatMoney,
} from "../../../operations/ui/components/shared";
import {
  useClaim,
  useDecideClaim,
  useOrgRating,
  useReviewClaim,
  useSettleClaim,
} from "../../server/hooks";
import type { Claim } from "../../server/types";
import { ClaimStatusPill } from "./claim-shared";

type Action = "review" | "decide" | "settle" | null;

export function ClaimDetailSheet({
  claimId,
  onClose,
  onOpenIncident,
  orgNames,
}: {
  claimId: number | null;
  onClose: () => void;
  onOpenIncident: (id: number) => void;
  orgNames: Map<number, string>;
}) {
  const { t } = useTranslation("claims");
  const claim = useClaim(claimId);
  return (
    <Sheet open={!!claimId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{claim.data?.claim_number ?? t("claim_n", { id: claimId ?? "" })}</SheetTitle>
          <SheetDescription>{t("claim_detail_help")}</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {claim.isLoading ? (
            <LoadingRows rows={6} />
          ) : claim.error ? (
            <ErrorState error={claim.error} onRetry={() => claim.refetch()} />
          ) : claim.data ? (
            <ClaimBody claim={claim.data} onOpenIncident={onOpenIncident} orgNames={orgNames} />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ClaimBody({
  claim,
  onOpenIncident,
  orgNames,
}: {
  claim: Claim;
  onOpenIncident: (id: number) => void;
  orgNames: Map<number, string>;
}) {
  const { t } = useTranslation("claims");
  const { t: to } = useTranslation("operations");
  const [action, setAction] = useState<Action>(null);
  const org = (id: number | null) => (id ? orgNames.get(id) ?? `#${id}` : "—");
  const againstTransporter = claim.against_party === "transporter";

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-2 flex flex-wrap gap-1.5">
          <ClaimStatusPill status={claim.status} />
          <Pill tone="blue">{t(`claim_type_${claim.claim_type}`)}</Pill>
          <Pill tone="violet">{t(`party_${claim.against_party}`)}</Pill>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Amount label={t("claimed_amount")} value={formatMoney(claim.claimed_amount, claim.currency)} />
          <Amount
            label={t("approved_amount")}
            value={claim.approved_amount !== null ? formatMoney(claim.approved_amount, claim.currency) : "—"}
          />
          {againstTransporter && (
            <Amount
              label={t("deduction_amount")}
              value={claim.deduction_amount !== null ? formatMoney(claim.deduction_amount, claim.currency) : "—"}
            />
          )}
        </div>
      </section>

      {againstTransporter && (
        <InfoNote tone="warning">
          {t("payable_hold_explainer")}
          <div className="mt-1 font-medium">
            {claim.payable_hold_applied
              ? t("payable_hold_active", { id: claim.payable_id ?? "—" })
              : t("payable_hold_none")}
            {claim.deduction_applied_at
              ? ` · ${t("deduction_applied_on", { date: formatDateTime(claim.deduction_applied_at) })}`
              : ""}
          </div>
        </InfoNote>
      )}

      <ActionBar claim={claim} onAction={setAction} />

      <section className="divide-y">
        <DetailRow label={t("incident")}>
          <button type="button" className="text-primary hover:underline" onClick={() => onOpenIncident(claim.incident_id)}>
            {t("incident_n", { id: claim.incident_id })}
          </button>
        </DetailRow>
        <DetailRow label={t("shipment")}>
          <Link href={`/dashboard/cs/assign-transporter/${claim.ship_id}`} className="text-primary hover:underline">
            {to("ship_n", { id: claim.ship_id })}
          </Link>
          {claim.ship_item_id ? ` · ${to("item_n", { id: claim.ship_item_id })}` : ""}
        </DetailRow>
        <DetailRow label={t("claimant")}>{org(claim.claimant_organization_id)}</DetailRow>
        <DetailRow label={t("against")}>
          {t(`party_${claim.against_party}`)}
          {claim.against_organization_id ? ` — ${org(claim.against_organization_id)}` : ""}
          {claim.ship_insurance_id ? ` · ${t("insurance_n", { id: claim.ship_insurance_id })}` : ""}
        </DetailRow>
        {claim.description && (
          <DetailRow label={t("description")}>
            <span className="whitespace-pre-line">{claim.description}</span>
          </DetailRow>
        )}
        <DetailRow label={t("created")}>{formatDateTime(claim.created_at)}</DetailRow>
        <DetailRow label={t("submitted")}>{formatDateTime(claim.submitted_at)}</DetailRow>
        <DetailRow label={t("review_started")}>{formatDateTime(claim.review_started_at)}</DetailRow>
        <DetailRow label={t("decided")}>{formatDateTime(claim.decided_at)}</DetailRow>
        {claim.decision_note && (
          <DetailRow label={t("decision_note")}>
            <span className="whitespace-pre-line">{claim.decision_note}</span>
          </DetailRow>
        )}
        <DetailRow label={t("settled")}>{formatDateTime(claim.settled_at)}</DetailRow>
        {claim.settlement_reference && (
          <DetailRow label={t("settlement_reference")}>
            <span className="font-mono">{claim.settlement_reference}</span>
          </DetailRow>
        )}
      </section>

      {claim.against_organization_id && <RatingCard orgId={claim.against_organization_id} />}

      <Dialog open={action !== null} onOpenChange={(o) => !o && setAction(null)}>
        <DialogContent>
          {action === "review" && <ReviewForm claim={claim} onClose={() => setAction(null)} />}
          {action === "decide" && <DecideForm claim={claim} onClose={() => setAction(null)} />}
          {action === "settle" && <SettleForm claim={claim} onClose={() => setAction(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Amount({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-semibold">{value}</div>
    </div>
  );
}

function ActionBar({ claim, onAction }: { claim: Claim; onAction: (a: Action) => void }) {
  const { t } = useTranslation("claims");
  const canReview = claim.status === "submitted";
  const canDecide = claim.status === "submitted" || claim.status === "under_review";
  const canSettle = claim.status === "approved";
  if (!canReview && !canDecide && !canSettle) {
    return (
      <p className="text-sm text-muted-foreground">
        {claim.status === "draft" ? t("draft_no_actions") : t("no_actions")}
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {canReview && (
        <Button variant="outline" size="sm" onClick={() => onAction("review")}>
          <Search className="h-4 w-4" />
          {t("start_review")}
        </Button>
      )}
      {canDecide && (
        <Button size="sm" onClick={() => onAction("decide")}>
          <Gavel className="h-4 w-4" />
          {t("decide")}
        </Button>
      )}
      {canSettle && (
        <Button size="sm" onClick={() => onAction("settle")}>
          <HandCoins className="h-4 w-4" />
          {t("settle")}
        </Button>
      )}
    </div>
  );
}

function ReviewForm({ claim, onClose }: { claim: Claim; onClose: () => void }) {
  const { t } = useTranslation("claims");
  const [note, setNote] = useState("");
  const review = useReviewClaim();
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("start_review")}</DialogTitle>
        <DialogDescription>{t("start_review_help")}</DialogDescription>
      </DialogHeader>
      <Field label={t("note_optional")}>
        <Textarea value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={review.isPending}>
          {t("cancel")}
        </Button>
        <Button
          disabled={review.isPending}
          onClick={() => review.mutate({ id: claim.id, note: note.trim() || undefined }, { onSuccess: onClose })}
        >
          {review.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("start_review")}
        </Button>
      </DialogFooter>
    </>
  );
}

const MONEY_RE = /^\d{1,10}(\.\d{1,2})?$/;

function DecideForm({ claim, onClose }: { claim: Claim; onClose: () => void }) {
  const { t } = useTranslation("claims");
  const decide = useDecideClaim();
  const againstTransporter = claim.against_party === "transporter";
  const claimed = Number(claim.claimed_amount);
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [approved, setApproved] = useState(String(claim.claimed_amount ?? ""));
  const [deduction, setDeduction] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const schema = z
    .object({
      decision: z.enum(["approve", "reject"]),
      approved: z.string().trim(),
      deduction: z.string().trim(),
      note: z.string().trim().max(2000, t("err_too_long")),
    })
    .superRefine((v, ctx) => {
      if (v.decision === "approve") {
        if (!MONEY_RE.test(v.approved)) {
          ctx.addIssue({ code: "custom", path: ["approved"], message: t("err_amount") });
        } else if (Number(v.approved) > claimed) {
          ctx.addIssue({ code: "custom", path: ["approved"], message: t("err_approved_exceeds") });
        }
        if (v.deduction) {
          if (!MONEY_RE.test(v.deduction)) {
            ctx.addIssue({ code: "custom", path: ["deduction"], message: t("err_amount") });
          } else if (MONEY_RE.test(v.approved) && Number(v.deduction) > Number(v.approved)) {
            ctx.addIssue({ code: "custom", path: ["deduction"], message: t("err_deduction_exceeds") });
          }
        }
      } else if (!v.note) {
        ctx.addIssue({ code: "custom", path: ["note"], message: t("err_reject_note") });
      }
    });

  const submit = () => {
    const parsed = schema.safeParse({ decision, approved, deduction, note });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) {
        const k = String(i.path[0] ?? "form");
        if (!errs[k]) errs[k] = i.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});
    decide.mutate(
      {
        id: claim.id,
        payload:
          decision === "approve"
            ? {
                decision,
                approved_amount: approved.trim(),
                ...(againstTransporter && deduction.trim() ? { deduction_amount: deduction.trim() } : {}),
                decision_note: note.trim() || null,
              }
            : { decision, decision_note: note.trim() },
      },
      { onSuccess: onClose },
    );
  };

  const err = (k: string) => (errors[k] ? <span className="text-xs text-destructive">{errors[k]}</span> : null);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("decide_claim", { number: claim.claim_number })}</DialogTitle>
        <DialogDescription>
          {t("claimed_value", { amount: formatMoney(claim.claimed_amount, claim.currency) })}
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-2">
        <Button variant={decision === "approve" ? "default" : "outline"} onClick={() => setDecision("approve")}>
          <CheckCircle2 className="h-4 w-4" />
          {t("approve")}
        </Button>
        <Button
          variant={decision === "reject" ? "destructive" : "outline"}
          onClick={() => setDecision("reject")}
        >
          {t("reject")}
        </Button>
      </div>

      {decision === "approve" ? (
        <div className="grid gap-3">
          <Field label={t("approved_amount_currency", { currency: claim.currency })}>
            <Input inputMode="decimal" value={approved} onChange={(e) => setApproved(e.target.value)} />
            {err("approved")}
          </Field>
          {againstTransporter ? (
            <>
              <Field label={t("deduction_amount_optional")}>
                <Input
                  inputMode="decimal"
                  value={deduction}
                  placeholder={approved}
                  onChange={(e) => setDeduction(e.target.value)}
                />
                <span className="text-xs font-normal text-muted-foreground">{t("deduction_help")}</span>
                {err("deduction")}
              </Field>
              <InfoNote tone="warning">{t("deduction_explainer")}</InfoNote>
            </>
          ) : (
            <InfoNote>{t("no_deduction_for_party", { party: t(`party_${claim.against_party}`) })}</InfoNote>
          )}
          <Field label={t("decision_note_optional")}>
            <Textarea value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
            {err("note")}
          </Field>
        </div>
      ) : (
        <div className="grid gap-3">
          <Field label={t("decision_note_required")}>
            <Textarea value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
            {err("note")}
          </Field>
          {againstTransporter && <InfoNote>{t("reject_releases_hold")}</InfoNote>}
        </div>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={decide.isPending}>
          {t("cancel")}
        </Button>
        <Button
          variant={decision === "reject" ? "destructive" : "default"}
          onClick={submit}
          disabled={decide.isPending}
        >
          {decide.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {decision === "approve" ? t("approve_claim") : t("reject_claim")}
        </Button>
      </DialogFooter>
    </>
  );
}

function SettleForm({ claim, onClose }: { claim: Claim; onClose: () => void }) {
  const { t } = useTranslation("claims");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const settle = useSettleClaim();
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("settle_claim")}</DialogTitle>
        <DialogDescription>
          {t("settle_claim_help", { amount: formatMoney(claim.approved_amount, claim.currency) })}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-3">
        <Field label={t("settlement_reference")}>
          <Input value={reference} maxLength={255} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label={t("note_optional")}>
          <Textarea value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={settle.isPending}>
          {t("cancel")}
        </Button>
        <Button
          disabled={settle.isPending}
          onClick={() =>
            settle.mutate(
              { id: claim.id, settlement_reference: reference.trim(), note: note.trim() },
              { onSuccess: onClose },
            )
          }
        >
          {settle.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("settle")}
        </Button>
      </DialogFooter>
    </>
  );
}

function RatingCard({ orgId }: { orgId: number }) {
  const { t } = useTranslation("claims");
  const rating = useOrgRating(orgId);
  if (rating.isLoading || rating.error || !rating.data) return null;
  const r = rating.data;
  return (
    <section className="rounded-lg border p-3 text-sm">
      <div className="mb-1 font-semibold">{t("against_org_rating", { name: r.name ?? `#${orgId}` })}</div>
      <div className="flex items-center gap-1">
        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
        {r.average !== null ? r.average.toFixed(1) : "—"}
        <span className="text-muted-foreground">({t("ratings_count", { count: r.count })})</span>
      </div>
    </section>
  );
}

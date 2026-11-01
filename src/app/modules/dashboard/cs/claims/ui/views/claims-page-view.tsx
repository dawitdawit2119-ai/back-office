"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Paperclip } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  DataState,
  Field,
  FilterBar,
  FilterSelect,
  InfoNote,
  PageHeader,
  Pagination,
  Panel,
  Pill,
  formatDateTime,
  formatMoney,
  parseOptionalInt,
  severityTone,
} from "../../../operations/ui/components/shared";
import { useOrganizations } from "../../../operations/server/hooks";
import { useClaims, useIncidents } from "../../server/hooks";
import {
  CLAIM_PARTIES,
  CLAIM_STATUSES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  INCIDENT_TYPES,
  type ClaimFilters,
  type IncidentFilters,
} from "../../server/types";
import { ClaimDetailSheet } from "../components/claim-detail-sheet";
import { IncidentDetailSheet } from "../components/incident-detail-sheet";
import { ClaimStatusPill, IncidentStatusPill } from "../components/claim-shared";

type Tab = "incidents" | "claims";

export function ClaimsPageView() {
  const { t } = useTranslation("claims");
  const params = useSearchParams();
  const initialIncident = parseOptionalInt(params.get("incident") ?? "") ?? null;
  const initialClaim = parseOptionalInt(params.get("claim") ?? "") ?? null;
  const [tab, setTab] = useState<Tab>(
    params.get("tab") === "claims" || initialClaim ? "claims" : "incidents",
  );
  const [incidentId, setIncidentId] = useState<number | null>(initialIncident);
  const [claimId, setClaimId] = useState<number | null>(initialClaim);

  const shippers = useOrganizations("shipper");
  const transporters = useOrganizations("transporter");
  const orgNames = useMemo(() => {
    const m = new Map<number, string>();
    for (const o of [...(shippers.data ?? []), ...(transporters.data ?? [])]) {
      m.set(o.id, o.name ?? `#${o.id}`);
    }
    return m;
  }, [shippers.data, transporters.data]);

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader title={t("claims_title")} description={t("claims_description")} />

      <InfoNote tone="warning">{t("claims_money_explainer")}</InfoNote>

      <div className="inline-flex rounded-lg border bg-muted/40 p-1" role="tablist">
        {(["incidents", "claims"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              tab === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(`tab_${k}`)}
          </button>
        ))}
      </div>

      {tab === "incidents" ? (
        <IncidentsTab orgNames={orgNames} onOpen={setIncidentId} />
      ) : (
        <ClaimsTab orgNames={orgNames} onOpen={setClaimId} />
      )}

      <IncidentDetailSheet
        incidentId={incidentId}
        onClose={() => setIncidentId(null)}
        onOpenClaim={(id) => {
          setIncidentId(null);
          setClaimId(id);
        }}
        orgNames={orgNames}
      />
      <ClaimDetailSheet
        claimId={claimId}
        onClose={() => setClaimId(null)}
        onOpenIncident={(id) => {
          setClaimId(null);
          setIncidentId(id);
        }}
        orgNames={orgNames}
      />
    </div>
  );
}

function ShipIdFilter({ onChange }: { onChange: (v: number | undefined) => void }) {
  const { t } = useTranslation("claims");
  const [value, setValue] = useState("");
  return (
    <Field label={t("ship_id")}>
      <Input
        className="h-9 w-28 bg-background"
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => onChange(parseOptionalInt(value))}
        onKeyDown={(e) => e.key === "Enter" && onChange(parseOptionalInt(value))}
      />
    </Field>
  );
}

function IncidentsTab({
  orgNames,
  onOpen,
}: {
  orgNames: Map<number, string>;
  onOpen: (id: number) => void;
}) {
  const { t } = useTranslation("claims");
  const { t: to } = useTranslation("operations");
  const [filters, setFilters] = useState<IncidentFilters>({ page: 1, per_page: 20 });
  const query = useIncidents(filters);
  const items = query.data?.items ?? [];
  const update = (patch: Partial<IncidentFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-4">
      <FilterBar>
        <FilterSelect
          label={t("status")}
          value={filters.status}
          options={INCIDENT_STATUSES}
          renderLabel={(v) => t(`incident_status_${v}`)}
          onChange={(v) => update({ status: v })}
        />
        <FilterSelect
          label={t("incident_type")}
          value={filters.type}
          options={INCIDENT_TYPES}
          renderLabel={(v) => t(`incident_type_${v}`)}
          onChange={(v) => update({ type: v })}
        />
        <FilterSelect
          label={t("severity")}
          value={filters.severity}
          options={INCIDENT_SEVERITIES}
          renderLabel={(v) => to(`severity_${v}`)}
          onChange={(v) => update({ severity: v })}
        />
        <ShipIdFilter onChange={(v) => update({ ship_id: v })} />
        <button
          type="button"
          className="ml-auto text-sm text-primary hover:underline"
          onClick={() => query.refetch()}
        >
          {to("refresh")}
        </button>
      </FilterBar>

      <Panel>
        <DataState
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={items.length === 0}
          onRetry={() => query.refetch()}
          emptyTitle={t("no_incidents")}
          emptyDescription={t("no_incidents_help")}
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("incident")}</TableHead>
                  <TableHead>{t("shipment")}</TableHead>
                  <TableHead>{t("parties")}</TableHead>
                  <TableHead>{t("occurred_at")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((i) => (
                  <TableRow key={i.id} className="cursor-pointer" onClick={() => onOpen(i.id)}>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium">#{i.id}</span>
                        <Pill tone="blue">{t(`incident_type_${i.type}`)}</Pill>
                        <Pill tone={severityTone(i.severity)}>{to(`severity_${i.severity}`)}</Pill>
                        {i.attachment_count > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
                            <Paperclip className="h-3 w-3" />
                            {i.attachment_count}
                          </span>
                        )}
                      </div>
                      {i.title && <div className="mt-1 max-w-xs truncate text-sm">{i.title}</div>}
                      {i.truck_alert_id && (
                        <div className="text-xs text-muted-foreground">
                          {t("from_alert_n", { id: i.truck_alert_id })}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {to("ship_n", { id: i.ship_id })}
                      {i.ship_item_id && (
                        <div className="text-xs text-muted-foreground">{to("item_n", { id: i.ship_item_id })}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      <div>{orgNames.get(i.shipper_organization_id) ?? `#${i.shipper_organization_id}`}</div>
                      {i.transporter_organization_id && (
                        <div className="text-xs text-muted-foreground">
                          {orgNames.get(i.transporter_organization_id) ?? `#${i.transporter_organization_id}`}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">{formatDateTime(i.occurred_at)}</TableCell>
                    <TableCell>
                      <IncidentStatusPill status={i.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={filters.page}
            pages={query.data?.pages ?? 1}
            total={query.data?.total ?? 0}
            onPage={(p) => update({ page: p })}
            disabled={query.isFetching}
          />
        </DataState>
      </Panel>
    </div>
  );
}

function ClaimsTab({
  orgNames,
  onOpen,
}: {
  orgNames: Map<number, string>;
  onOpen: (id: number) => void;
}) {
  const { t } = useTranslation("claims");
  const { t: to } = useTranslation("operations");
  const [filters, setFilters] = useState<ClaimFilters>({ page: 1, per_page: 20 });
  const query = useClaims(filters);
  const items = query.data?.items ?? [];
  const update = (patch: Partial<ClaimFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-4">
      <FilterBar>
        <FilterSelect
          label={t("status")}
          value={filters.status}
          options={CLAIM_STATUSES}
          renderLabel={(v) => t(`claim_status_${v}`)}
          onChange={(v) => update({ status: v })}
        />
        <FilterSelect
          label={t("against")}
          value={filters.against_party}
          options={CLAIM_PARTIES}
          renderLabel={(v) => t(`party_${v}`)}
          onChange={(v) => update({ against_party: v })}
        />
        <ShipIdFilter onChange={(v) => update({ ship_id: v })} />
        <button
          type="button"
          className="ml-auto text-sm text-primary hover:underline"
          onClick={() => query.refetch()}
        >
          {to("refresh")}
        </button>
      </FilterBar>

      <Panel>
        <DataState
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={items.length === 0}
          onRetry={() => query.refetch()}
          emptyTitle={t("no_claims")}
          emptyDescription={t("no_claims_help")}
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("claim")}</TableHead>
                  <TableHead>{t("claimant")}</TableHead>
                  <TableHead>{t("against")}</TableHead>
                  <TableHead className="text-right">{t("claimed_amount")}</TableHead>
                  <TableHead className="text-right">{t("approved_amount")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((c) => (
                  <TableRow key={c.id} className="cursor-pointer" onClick={() => onOpen(c.id)}>
                    <TableCell>
                      <div className="font-mono font-medium">{c.claim_number}</div>
                      <div className="text-xs text-muted-foreground">
                        {t(`claim_type_${c.claim_type}`)} · {to("ship_n", { id: c.ship_id })} ·{" "}
                        {formatDateTime(c.submitted_at ?? c.created_at)}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {orgNames.get(c.claimant_organization_id) ?? `#${c.claimant_organization_id}`}
                    </TableCell>
                    <TableCell className="text-sm">
                      {t(`party_${c.against_party}`)}
                      {c.against_organization_id && (
                        <div className="text-xs text-muted-foreground">
                          {orgNames.get(c.against_organization_id) ?? `#${c.against_organization_id}`}
                        </div>
                      )}
                      {c.payable_hold_applied && (
                        <Pill tone="amber" className="mt-1">
                          {t("payable_on_hold")}
                        </Pill>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {formatMoney(c.claimed_amount, c.currency)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {c.approved_amount !== null ? formatMoney(c.approved_amount, c.currency) : "—"}
                      {c.deduction_amount !== null && Number(c.deduction_amount) > 0 && (
                        <div className="text-xs text-muted-foreground">
                          {t("deduction_value", { amount: formatMoney(c.deduction_amount, c.currency) })}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <ClaimStatusPill status={c.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination
            page={filters.page}
            pages={query.data?.pages ?? 1}
            total={query.data?.total ?? 0}
            onPage={(p) => update({ page: p })}
            disabled={query.isFetching}
          />
        </DataState>
      </Panel>
    </div>
  );
}

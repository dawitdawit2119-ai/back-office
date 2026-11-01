"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useNotificationLogs } from "../../server/hooks";
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES,
  type NotificationLogFilters,
} from "../../server/types";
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
  type Tone,
} from "../components/shared";

const STATUS_TONE: Record<string, Tone> = {
  sent: "green",
  pending: "blue",
  failed: "red",
  skipped: "gray",
  deferred: "amber",
};

/** Known events emitted by the backend (free text is also accepted). */
const KNOWN_EVENTS = [
  "incident_reported",
  "incident_updated",
  "claim_submitted",
  "claim_decided",
  "claim_settled",
  "driver_login_code",
  "driver_app_invite",
  "onboarding_approved",
  "onboarding_rejected",
  "onboarding_changes_requested",
  "payout_sla_breached",
  "payout_stuck",
  "invoice_issued",
  "invoice_overdue",
];

export function NotificationLogsView() {
  const { t } = useTranslation("operations");
  const [filters, setFilters] = useState<NotificationLogFilters>({ page: 1, per_page: 20 });
  const [eventInput, setEventInput] = useState("");
  const [recipientTypeInput, setRecipientTypeInput] = useState("");
  const query = useNotificationLogs(filters);
  const items = query.data?.items ?? [];

  const update = (patch: Partial<NotificationLogFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        title={t("notifications_title")}
        description={t("notifications_description")}
        onRefresh={() => query.refetch()}
        refreshing={query.isFetching}
      />

      <InfoNote>{t("notifications_privacy_note")}</InfoNote>

      <FilterBar>
        <Field label={t("event")}>
          <Input
            className="h-9 w-56 bg-background"
            list="cs-ops-notification-events"
            placeholder="claim_decided"
            value={eventInput}
            onChange={(e) => setEventInput(e.target.value)}
            onBlur={() => update({ event: eventInput.trim() || undefined })}
            onKeyDown={(e) => e.key === "Enter" && update({ event: eventInput.trim() || undefined })}
          />
          <datalist id="cs-ops-notification-events">
            {KNOWN_EVENTS.map((ev) => (
              <option key={ev} value={ev} />
            ))}
          </datalist>
        </Field>
        <FilterSelect
          label={t("channel")}
          value={filters.channel}
          options={NOTIFICATION_CHANNELS}
          renderLabel={(v) => t(`channel_${v}`)}
          onChange={(v) => update({ channel: v })}
        />
        <FilterSelect
          label={t("status")}
          value={filters.status}
          options={NOTIFICATION_STATUSES}
          renderLabel={(v) => t(`notification_status_${v}`)}
          onChange={(v) => update({ status: v })}
        />
        <Field label={t("recipient_type")}>
          <Input
            className="h-9 w-36 bg-background"
            placeholder="organization"
            value={recipientTypeInput}
            onChange={(e) => setRecipientTypeInput(e.target.value)}
            onBlur={() => update({ recipient_type: recipientTypeInput.trim() || undefined })}
            onKeyDown={(e) =>
              e.key === "Enter" && update({ recipient_type: recipientTypeInput.trim() || undefined })
            }
          />
        </Field>
      </FilterBar>

      <Panel>
        <DataState
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={items.length === 0}
          onRetry={() => query.refetch()}
          emptyTitle={t("no_notifications")}
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("created")}</TableHead>
                  <TableHead>{t("event")}</TableHead>
                  <TableHead>{t("channel")}</TableHead>
                  <TableHead>{t("recipient")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead>{t("provider")}</TableHead>
                  <TableHead className="text-right">{t("attempts")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatDateTime(l.created_at)}
                      {l.sent_at && (
                        <div className="text-xs text-muted-foreground">
                          {t("sent_at_value", { date: formatDateTime(l.sent_at) })}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{l.event}</TableCell>
                    <TableCell>
                      <Pill tone="violet">{t(`channel_${l.channel}`)}</Pill>
                      {l.language && (
                        <span className="ml-1 text-xs uppercase text-muted-foreground">{l.language}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="font-mono">{l.recipient_masked ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">
                        {l.recipient_type}
                        {l.recipient_id ? ` #${l.recipient_id}` : ""}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Pill tone={STATUS_TONE[l.status] ?? "gray"}>
                        {t(`notification_status_${l.status}`)}
                      </Pill>
                      {l.error && (
                        <div className="mt-1 max-w-xs truncate text-xs text-destructive" title={l.error}>
                          {l.error}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{l.provider ?? "—"}</TableCell>
                    <TableCell className="text-right">{l.attempt_count}</TableCell>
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

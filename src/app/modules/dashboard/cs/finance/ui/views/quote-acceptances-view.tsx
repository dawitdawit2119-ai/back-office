"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, toCents } from "../../lib/format";
import { useOrgNames, useQuoteAcceptances } from "../../lib/hooks";
import { EmptyState, Field, MoneyText, PageHeader, parseId, QueryState } from "../components/shared";

export function QuoteAcceptancesView() {
  const { t } = useTranslation("finance");
  const [input, setInput] = useState("");
  const [shipId, setShipId] = useState<number | undefined>();
  const orgName = useOrgNames("shipper");
  const { data, isLoading, error, refetch } = useQuoteAcceptances(shipId);
  const items = data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title={t("quote_acceptances_title")} description={t("quote_acceptances_desc")} />
      <form
        className="flex max-w-md items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setShipId(parseId(input));
        }}
      >
        <Field label={t("ship_id")} htmlFor="qa-ship" className="flex-1">
          <Input id="qa-ship" inputMode="numeric" value={input} onChange={(e) => setInput(e.target.value)} />
        </Field>
        <Button type="submit" disabled={!parseId(input)}>
          <Search className="mr-2 h-4 w-4" />
          {t("search")}
        </Button>
      </form>
      {!shipId ? (
        <EmptyState message={t("enter_ship_id")} />
      ) : (
        <QueryState
          isLoading={isLoading}
          error={error}
          isEmpty={items.length === 0}
          onRetry={() => refetch()}
          emptyMessage={t("no_quote_acceptances")}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("quote_reference")}</TableHead>
                <TableHead>{t("shipper")}</TableHead>
                <TableHead>{t("accepted_at")}</TableHead>
                <TableHead>{t("accepted_by")}</TableHead>
                <TableHead>{t("accepted_items")}</TableHead>
                <TableHead className="text-right">{t("quoted_total")}</TableHead>
                <TableHead className="text-right">{t("accepted_total")}</TableHead>
                <TableHead>{t("evidence")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="font-medium">{q.quote_reference}</TableCell>
                  <TableCell className="max-w-48 truncate">{orgName(q.organization_id)}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{formatDateTime(q.accepted_at)}</TableCell>
                  <TableCell className="text-xs">#{q.accepted_by_user_id}</TableCell>
                  <TableCell className="text-xs">{q.accepted_ship_item_ids.map((i) => `#${i}`).join(", ")}</TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={q.quoted_total} />
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText
                      value={q.accepted_total}
                      className={toCents(q.accepted_total) !== toCents(q.quoted_total) ? "font-medium text-orange-700" : "font-medium"}
                    />
                  </TableCell>
                  <TableCell className="max-w-64 text-xs text-muted-foreground">
                    <div>{t("terms_version", { version: q.terms_version })}</div>
                    <div>IP: {q.ip_address ?? "—"}</div>
                    <div className="truncate" title={q.user_agent ?? ""}>
                      {q.user_agent ?? "—"}
                    </div>
                    <div className="truncate font-mono" title={q.document_hash}>
                      {t("document_hash")}: {q.document_hash}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryState>
      )}
    </div>
  );
}

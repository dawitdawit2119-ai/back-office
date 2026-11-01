"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ExternalLink, Landmark, Loader2, MessageSquarePlus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  useAddCustomsNote,
  useShipCustomsDeclarations,
} from "../../server/hooks/use-marketplace";
import { getApiErrorInfo } from "../../server/api-error";
import { formatDateTime, formatMoney } from "./format";

const CUSTOMS_STATUS_CLASS: Record<string, string> = {
  released: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  held: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300",
  inspection: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300",
  duty_paid: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300",
};

export function CustomsDeclarationsCard({ shipId }: { shipId: string }) {
  const { t } = useTranslation("pricing");
  const { data, isLoading, isError, error } = useShipCustomsDeclarations(shipId);
  const addNote = useAddCustomsNote(shipId);
  const [noteFor, setNoteFor] = useState<number | null>(null);
  const [note, setNote] = useState("");

  const submit = (declarationId: number) => {
    const text = note.trim();
    if (!text) return;
    addNote.mutate(
      { declarationId, note: text },
      {
        onSuccess: () => {
          setNote("");
          setNoteFor(null);
        },
      },
    );
  };

  const items = data?.items ?? [];

  return (
    <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Landmark className="h-5 w-5 text-brand-primary" />
          {t("customs_title")}
          {!isLoading && (
            <Badge variant="outline" className="ml-1">
              {items.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
        ) : isError ? (
          <p className="text-sm text-red-600">{getApiErrorInfo(error, t("customs_failed")).message}</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-zinc-500">{t("customs_none")}</p>
        ) : (
          items.map((d) => (
            <div key={d.id} className="rounded-lg border p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm">
                  <span className="font-semibold">
                    {d.declaration_number || t("customs_no_number")}
                  </span>
                  <span className="ml-2 text-xs text-zinc-500">
                    {t(`customs_office_${d.customs_office}`, { defaultValue: d.customs_office })}
                  </span>
                </div>
                <Badge
                  variant="outline"
                  className={cn("text-[10px]", CUSTOMS_STATUS_CLASS[d.status])}
                >
                  {t(`customs_status_${d.status}`, { defaultValue: d.status })}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <span>
                  {t("duty")}: <b>{formatMoney(d.duty_amount, d.duty_currency)}</b>
                </span>
                <span>
                  {t("status_changed")}: {formatDateTime(d.status_changed_at)}
                </span>
                {d.released_at && (
                  <span>
                    {t("released_at")}: {formatDateTime(d.released_at)}
                  </span>
                )}
              </div>

              {d.documents.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {d.documents.map((doc) =>
                    doc.presigned_url ? (
                      <a
                        key={doc.id}
                        href={doc.presigned_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-900"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {doc.original_filename ||
                          t(`customs_doc_${doc.document_type}`, { defaultValue: doc.document_type })}
                      </a>
                    ) : (
                      <span key={doc.id} className="rounded-md border px-2 py-1 text-xs text-zinc-500">
                        {doc.original_filename || doc.document_type}
                      </span>
                    ),
                  )}
                </div>
              )}

              {d.events.length > 0 && (
                <ol className="space-y-1.5 border-l pl-3 text-xs">
                  {[...d.events]
                    .sort((a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime())
                    .map((ev) => (
                      <li key={ev.id}>
                        <span className="text-zinc-500">{formatDateTime(ev.occurred_at)}</span>
                        {ev.to_status && (
                          <span className="ml-2 font-medium">
                            {ev.from_status
                              ? `${t(`customs_status_${ev.from_status}`, { defaultValue: ev.from_status })} → `
                              : ""}
                            {t(`customs_status_${ev.to_status}`, { defaultValue: ev.to_status })}
                          </span>
                        )}
                        {ev.note && <p className="text-zinc-700 dark:text-zinc-300">{ev.note}</p>}
                      </li>
                    ))}
                </ol>
              )}

              {noteFor === d.id ? (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    maxLength={4000}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t("customs_note_placeholder")}
                    className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setNoteFor(null)}>
                      {t("cancel")}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => submit(d.id)}
                      disabled={addNote.isPending || !note.trim()}
                      className="bg-brand-primary hover:bg-brand-primary/90 text-white"
                    >
                      {addNote.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                      {t("add_note")}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => {
                    setNote("");
                    setNoteFor(d.id);
                  }}
                >
                  <MessageSquarePlus className="h-4 w-4 mr-1" />
                  {t("add_note")}
                </Button>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

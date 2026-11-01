"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Archive, Download, FileText, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useDownloadShipVault,
  useShipVault,
} from "../../server/hooks/use-marketplace";
import { getApiErrorInfo } from "../../server/api-error";
import type { VaultEntry } from "../../server/marketplace-types";

export function DocumentVaultCard({ shipId }: { shipId: string }) {
  const { t } = useTranslation("pricing");
  const { data, isLoading, isError, error } = useShipVault(shipId);
  const download = useDownloadShipVault(shipId);

  const byCategory = useMemo(() => {
    const m = new Map<string, VaultEntry[]>();
    (data?.items ?? []).forEach((e) => {
      const arr = m.get(e.category) ?? [];
      arr.push(e);
      m.set(e.category, arr);
    });
    return Array.from(m.entries());
  }, [data?.items]);

  return (
    <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Archive className="h-5 w-5 text-brand-primary" />
            {t("vault_title")}
            {data && (
              <Badge variant="outline" className="ml-1">
                {data.total}
              </Badge>
            )}
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() => download.mutate()}
            disabled={download.isPending || !data || data.total === 0}
          >
            {download.isPending ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-1" />
            )}
            {t("vault_download_zip")}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
        ) : isError ? (
          <p className="text-sm text-red-600">{getApiErrorInfo(error, t("vault_failed")).message}</p>
        ) : byCategory.length === 0 ? (
          <p className="text-sm text-zinc-500">{t("vault_empty")}</p>
        ) : (
          <div className="space-y-3">
            {byCategory.map(([category, entries]) => (
              <div key={category}>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  {t(`vault_category_${category}`, { defaultValue: category.replace(/_/g, " ") })}
                </p>
                <ul className="space-y-1">
                  {entries.map((e) => (
                    <li
                      key={`${e.category}-${e.document_id}-${e.file}`}
                      className="flex items-center gap-2 text-xs"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span className="truncate font-mono" title={e.file}>
                        {e.file}
                      </span>
                      <Badge variant="outline" className="ml-auto h-5 shrink-0 text-[10px]">
                        {e.document_type.replace(/_/g, " ").toLowerCase()}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

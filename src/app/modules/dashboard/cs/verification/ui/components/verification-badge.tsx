"use client";

import { XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { failedCodes } from "../../lib/normalize";
import type { VerificationSummary } from "../../lib/types";
import { Pill, RiskBadge, StatusBadge, useVerificationLabels } from "./badges";

/**
 * Compact verification summary (§5 `verification` object): status + risk + failed-check count.
 * Reusable on any CS page that lists documents. Renders nothing when `summary` is missing.
 */
export function VerificationBadge({
  summary,
  className,
  showStatus = true,
}: {
  summary: VerificationSummary | null | undefined;
  className?: string;
  showStatus?: boolean;
}) {
  const { t } = useTranslation("verification");
  const labels = useVerificationLabels();
  if (!summary) return null;
  const failed = failedCodes(summary);
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1", className)}>
      {showStatus && <StatusBadge status={summary.status} />}
      <RiskBadge risk={summary.risk_level} />
      {failed.length > 0 && (
        <Pill
          className="bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900"
          title={failed.map((c) => labels.check(c)).join(", ")}
        >
          <XCircle className="h-3 w-3" aria-hidden />
          {t("failed_count", { count: failed.length })}
        </Pill>
      )}
    </span>
  );
}

export default VerificationBadge;

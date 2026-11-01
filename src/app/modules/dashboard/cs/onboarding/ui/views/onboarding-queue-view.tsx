"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ClipboardCheck, RefreshCw, Search } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

import { useOnboardingQueue } from "../../hooks/use-onboarding";
import {
  ONBOARDING_STATUSES,
  type OnboardingQueueParams,
  type OnboardingStatus,
  type SignupOrganizationType,
} from "../../server/types";
import { OnboardingStatusBadge, formatDateTime, useWaitingLabel } from "../components/onboarding-shared";

const PER_PAGE_OPTIONS = [10, 20, 50, 100];

export default function OnboardingQueueView() {
  const { t, i18n } = useTranslation("onboarding");
  const waitingLabel = useWaitingLabel();

  const [status, setStatus] = useState<OnboardingStatus | "all">("submitted");
  const [type, setType] = useState<SignupOrganizationType | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);

  // Debounce the free-text search.
  useEffect(() => {
    const id = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [status, type, dateFrom, dateTo, search, perPage]);

  const params = useMemo<OnboardingQueueParams>(
    () => ({
      page,
      per_page: perPage,
      status: status === "all" ? undefined : status,
      type: type === "all" ? undefined : type,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      search: search || undefined,
    }),
    [page, perPage, status, type, dateFrom, dateTo, search],
  );

  const { data, isLoading, isError, isFetching, refetch } = useOnboardingQueue(params);
  const items = data?.items ?? [];
  const totalPages = data?.pages ?? 1;

  const clearFilters = () => {
    setStatus("submitted");
    setType("all");
    setDateFrom("");
    setDateTo("");
    setSearchInput("");
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <ClipboardCheck className="h-6 w-6 text-brand-primary" />
            {t("queue_title")}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("queue_description")}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isLoading || isFetching}
          className="h-10"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          {t("refresh")}
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5 lg:col-span-2">
          <Label className="text-xs text-zinc-500">{t("filter_search")}</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
            <Input
              value={searchInput}
              maxLength={100}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("filter_search_placeholder")}
              className="pl-9"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-zinc-500">{t("filter_status")}</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as OnboardingStatus | "all")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("filter_all_statuses")}</SelectItem>
              {ONBOARDING_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`status_${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-zinc-500">{t("filter_type")}</Label>
          <Select value={type} onValueChange={(v) => setType(v as SignupOrganizationType | "all")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("filter_all_types")}</SelectItem>
              <SelectItem value="shipper">{t("org_type_shipper")}</SelectItem>
              <SelectItem value="transporter">{t("org_type_transporter")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-500">{t("filter_date_from")}</Label>
            <Input type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-500">{t("filter_date_to")}</Label>
            <Input type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} />
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-5 flex items-center justify-between text-xs text-zinc-500">
          <span>{t("queue_oldest_first")}</span>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            {t("clear_filters")}
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("col_organization")}</TableHead>
              <TableHead>{t("col_type")}</TableHead>
              <TableHead>{t("col_owner")}</TableHead>
              <TableHead>{t("col_tin")}</TableHead>
              <TableHead>{t("col_status")}</TableHead>
              <TableHead>{t("col_submitted")}</TableHead>
              <TableHead>{t("col_waiting")}</TableHead>
              <TableHead className="text-right">{t("col_actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={8}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-sm text-destructive">
                  {t("load_failed")}
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                  {t("queue_empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.organization_id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/dashboard/cs/onboarding/${item.organization_id}`}
                      className="hover:text-brand-primary hover:underline"
                    >
                      {item.organization_name || `#${item.organization_id}`}
                    </Link>
                    {item.submission_count > 1 && (
                      <span className="ml-2 text-xs text-zinc-500">
                        {t("resubmission_count", { count: item.submission_count })}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{t(`org_type_${item.organization_type}`, { defaultValue: item.organization_type })}</TableCell>
                  <TableCell>
                    <div className="text-sm">{item.owner_name || "—"}</div>
                    <div className="text-xs text-zinc-500">{item.owner_email || ""}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    <div>{item.tin || "—"}</div>
                    <div className="text-zinc-500">{item.trade_licence_number || ""}</div>
                  </TableCell>
                  <TableCell>
                    <OnboardingStatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    {formatDateTime(item.submitted_at, i18n.language)}
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap">{waitingLabel(item.waiting_since)}</TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/dashboard/cs/onboarding/${item.organization_id}`}>{t("review")}</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <span>{t("rows_per_page")}</span>
          <Select value={String(perPage)} onValueChange={(v) => setPerPage(Number(v))}>
            <SelectTrigger className="h-8 w-[80px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PER_PAGE_OPTIONS.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span>{t("total_count", { count: data?.total ?? 0 })}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-zinc-500">{t("page_of", { page, pages: totalPages })}</span>
          <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label={t("previous_page")}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} aria-label={t("next_page")}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

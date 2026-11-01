"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, FileSearch, Play, RefreshCw, Search, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { PER_PAGE_OPTIONS } from "../../lib/constants";
import {
  DEFAULT_FILTERS,
  errorMessage,
  filtersFromSearch,
  filtersToParams,
  filtersToSearch,
  formatDateTime,
  reviewHref,
  type QueueFilters,
} from "../../lib/format";
import { useVerificationList, useVerificationOrganizations, useVerificationStats } from "../../lib/hooks";
import { failedCodes } from "../../lib/normalize";
import {
  ASSIGNED_FILTERS,
  DOC_TYPES,
  RISK_LEVELS,
  SUBJECT_TYPES,
  TABS,
  type VerificationItem,
  type VerificationTab,
} from "../../lib/types";
import { FailedCheckChips, RiskBadge, SlaBadge, StatusBadge, useVerificationLabels } from "../components/badges";
import { StatsHeader } from "../components/stats-header";
import { VerificationNav } from "../components/verification-nav";

const ALL = "__all__";

export default function VerificationQueueView() {
  const { t, i18n } = useTranslation("verification");
  const labels = useVerificationLabels();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<QueueFilters>(() => filtersFromSearch(searchParams));
  const [searchInput, setSearchInput] = useState(filters.search);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);

  // Debounce free-text search.
  useEffect(() => {
    const id = setTimeout(() => setFilters((f) => (f.search === searchInput.trim() ? f : { ...f, search: searchInput.trim() })), 400);
    return () => clearTimeout(id);
  }, [searchInput]);

  // Keep filters in the URL (back from the review page restores them) and reset paging.
  useEffect(() => {
    setPage(1);
    const qs = filtersToSearch(filters).toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [filters, pathname, router]);

  const set = <K extends keyof QueueFilters>(key: K, value: QueueFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const params = useMemo(() => ({ ...filtersToParams(filters), page, per_page: perPage }), [filters, page, perPage]);
  const { data, isLoading, isError, error, isFetching, refetch } = useVerificationList(params);
  const { data: stats } = useVerificationStats();
  const { data: orgs } = useVerificationOrganizations();
  const items = data?.items ?? [];
  const totalPages = Math.max(1, data?.pages ?? 1);

  const clearFilters = () => {
    setSearchInput("");
    setFilters({ ...DEFAULT_FILTERS, tab: filters.tab });
  };

  const tabCount = (tab: VerificationTab) =>
    tab === "queue" ? stats?.pending : tab === "spot_checks" ? stats?.spot_checks : null;

  const firstReviewable = filters.tab !== "decided" ? items[0] : undefined;
  const cols = 8;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <VerificationNav />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight md:text-2xl">
            <FileSearch className="h-6 w-6 text-brand-primary" />
            {t("queue_title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("queue_description")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {firstReviewable && (
            <Button asChild size="sm">
              <Link href={reviewHref(firstReviewable.id, filters)}>
                <Play className="mr-1 h-4 w-4" />
                {t("start_reviewing")}
              </Link>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")} />
            {t("refresh")}
          </Button>
        </div>
      </div>

      <StatsHeader />

      {/* Tabs */}
      <div role="tablist" aria-label={t("tabs_label")} className="flex gap-1 border-b">
        {TABS.map((tab) => {
          const active = filters.tab === tab;
          const count = tabCount(tab);
          return (
            <button
              key={tab}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => set("tab", tab)}
              className={cn(
                "inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab === "spot_checks" && <Sparkles className="h-3.5 w-3.5" aria-hidden />}
              {t(`tab_${tab}`)}
              {typeof count === "number" && (
                <span className="rounded-full bg-zinc-100 px-1.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {filters.tab === "spot_checks" && <p className="text-xs text-muted-foreground">{t("spot_checks_hint")}</p>}

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
          <Label className="text-xs text-muted-foreground">{t("filter_search")}</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={searchInput}
              maxLength={100}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("filter_search_placeholder")}
              className="pl-9"
            />
          </div>
        </div>
        <FilterSelect
          label={t("filter_doc_type")}
          value={filters.doc_type}
          onChange={(v) => set("doc_type", v)}
          allLabel={t("filter_all")}
          options={DOC_TYPES.map((d) => ({ value: d, label: labels.docType(d) }))}
        />
        <FilterSelect
          label={t("filter_subject_type")}
          value={filters.subject_type}
          onChange={(v) => set("subject_type", v)}
          allLabel={t("filter_all")}
          options={SUBJECT_TYPES.map((s) => ({ value: s, label: labels.subjectType(s) }))}
        />
        <FilterSelect
          label={t("filter_risk")}
          value={filters.risk_level}
          onChange={(v) => set("risk_level", v)}
          allLabel={t("filter_all")}
          options={RISK_LEVELS.map((r) => ({ value: r, label: labels.risk(r) }))}
        />
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">{t("filter_assigned")}</Label>
          <Select value={filters.assigned} onValueChange={(v) => set("assigned", v as QueueFilters["assigned"])}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ASSIGNED_FILTERS.map((a) => (
                <SelectItem key={a} value={a}>
                  {t(`assigned_${a}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <FilterSelect
          label={t("filter_organization")}
          value={filters.organization_id}
          onChange={(v) => set("organization_id", v)}
          allLabel={t("filter_all")}
          options={(orgs ?? []).map((o) => ({ value: String(o.id), label: o.name || `#${o.id}` }))}
        />
        <div className="flex items-center justify-between gap-2 sm:col-span-2 lg:col-span-4 xl:col-span-7">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={filters.overdue} onCheckedChange={(v) => set("overdue", v === true)} />
            {t("filter_overdue_only")}
          </label>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="hidden sm:inline">{t("queue_sort_hint")}</span>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              {t("clear_filters")}
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("col_document")}</TableHead>
              <TableHead>{t("col_organization")}</TableHead>
              <TableHead>{filters.tab === "decided" ? t("col_decided") : t("col_sla")}</TableHead>
              <TableHead>{t("col_risk")}</TableHead>
              <TableHead>{t("col_failed_checks")}</TableHead>
              <TableHead>{filters.tab === "decided" ? t("col_status") : t("col_assignee")}</TableHead>
              <TableHead>{t("col_created")}</TableHead>
              <TableHead className="text-right">{t("col_actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={cols}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={cols} className="py-8 text-center text-sm text-destructive">
                  <p>{t("load_failed")}</p>
                  <p className="text-xs opacity-80">{errorMessage(error, t)}</p>
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
                    {t("retry")}
                  </Button>
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={cols} className="py-10 text-center text-sm text-muted-foreground">
                  {filters.tab === "queue" ? t("queue_empty") : t("list_empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <QueueRow key={item.id} item={item} filters={filters} locale={i18n.language} />
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{t("rows_per_page")}</span>
          <Select
            value={String(perPage)}
            onValueChange={(v) => {
              setPerPage(Number(v));
              setPage(1);
            }}
          >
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
          <span className="text-sm text-muted-foreground">{t("page_of", { page, pages: totalPages })}</span>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            aria-label={t("previous_page")}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label={t("next_page")}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  allLabel: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function QueueRow({ item, filters, locale }: { item: VerificationItem; filters: QueueFilters; locale: string }) {
  const { t } = useTranslation("verification");
  const labels = useVerificationLabels();
  const failed = failedCodes(item);
  const href = reviewHref(item.id, filters);
  const assignee = item.assigned_to_name ?? item.assignee_name;
  const decided = filters.tab === "decided";

  return (
    <TableRow>
      <TableCell>
        <Link href={href} className="font-medium hover:text-brand-primary hover:underline">
          {labels.docType(item.doc_type)}
        </Link>
        <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <span>{labels.subjectType(item.subject_type)}</span>
          {item.subject_link && (
            <span>
              · {t(`link_kind_${item.subject_link.kind}`, { defaultValue: item.subject_link.kind })} #{item.subject_link.id}
            </span>
          )}
          {item.spot_check && (
            <span className="rounded bg-violet-100 px-1 text-[11px] font-medium text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
              {t("spot_check")}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="max-w-[220px]">
        <div className="truncate text-sm">{item.organization_name || (item.organization_id ? `#${item.organization_id}` : "—")}</div>
      </TableCell>
      <TableCell className="whitespace-nowrap">
        {decided ? (
          <span className="text-sm">{formatDateTime(item.decided_at, locale)}</span>
        ) : item.status === "pending_review" ? (
          <SlaBadge dueAt={item.due_at} />
        ) : (
          <StatusBadge status={item.status} />
        )}
      </TableCell>
      <TableCell>
        <RiskBadge risk={item.risk_level} />
      </TableCell>
      <TableCell className="min-w-[160px]">
        {failed.length ? <FailedCheckChips codes={failed} /> : <span className="text-xs text-muted-foreground">—</span>}
      </TableCell>
      <TableCell className="whitespace-nowrap text-sm">
        {decided ? (
          <div className="space-y-0.5">
            <StatusBadge status={item.status} />
            {item.decision_source && (
              <div className="text-xs text-muted-foreground">{t(`source_${item.decision_source}`, { defaultValue: item.decision_source })}</div>
            )}
          </div>
        ) : assignee ? (
          assignee
        ) : (
          <span className="text-muted-foreground">{t("unassigned")}</span>
        )}
      </TableCell>
      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(item.created_at, locale)}</TableCell>
      <TableCell className="text-right">
        <Button asChild size="sm" variant="outline">
          <Link href={href}>{decided ? t("view") : t("review")}</Link>
        </Button>
      </TableCell>
    </TableRow>
  );
}

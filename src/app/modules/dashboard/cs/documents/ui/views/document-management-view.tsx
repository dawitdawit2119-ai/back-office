"use client";

import { useMemo, useState, useEffect } from "react";
import {
  RefreshCw,
  FileText,
  Building2,
  User,
  Truck,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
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

import {
  useOrganizations,
  type Organization,
} from "@/app/modules/dashboard/cs/organization/hooks/use-organizations";
import { useOrganizationDocumentsAll } from "../../hooks/use-organization-documents-all";
import { useDocumentPreview } from "../../hooks/use-document-preview";
import { useUpdateDocumentStatus } from "../../hooks/use-update-document-status";
import { SetStatusModal } from "../components/set-status-modal";
import type { OrganizationDocument } from "@/lib/api";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "in_active", label: "Inactive" },
];

const ENTITY_TYPE_OPTIONS = [
  { value: "all", label: "All entities" },
  { value: "organization", label: "Organization" },
  { value: "driver", label: "Driver" },
  { value: "truck", label: "Truck" },
];

const PER_PAGE_OPTIONS = [10, 20, 50, 100];

function getEntityType(
  doc: OrganizationDocument,
): "organization" | "driver" | "truck" {
  if (doc.driver_id != null) return "driver";
  if (doc.truck_id != null) return "truck";
  return "organization";
}

function formatDate(val: string | undefined, locale: string = "en") {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return val;
  }
}

function EntityIcon({ entityType }: { entityType?: string }) {
  switch (entityType?.toLowerCase()) {
    case "organization":
      return <Building2 className="h-4 w-4" />;
    case "driver":
      return <User className="h-4 w-4" />;
    case "truck":
      return <Truck className="h-4 w-4" />;
    default:
      return <FileText className="h-4 w-4" />;
  }
}

function StatusBadge({ status }: { status?: string }) {
  const { t } = useTranslation();
  const s = (status ?? "").toLowerCase();
  if (s === "approved") return <Badge variant="success">{t("approve")}</Badge>;
  if (s === "in_active")
    return <Badge variant="secondary">{t("inactive")}</Badge>;
  return <Badge variant="warning">{t("pending")}</Badge>;
}

function formatDocumentType(type: string) {
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function DocumentActionsMenu({
  doc,
  isUpdating,
  onView,
  onApprove,
  onSetPending,
  onSetInactive,
}: {
  doc: OrganizationDocument;
  isUpdating: boolean;
  onView: (doc: OrganizationDocument) => void | Promise<void>;
  onApprove: (doc: OrganizationDocument) => void;
  onSetPending: (doc: OrganizationDocument) => void;
  onSetInactive: (doc: OrganizationDocument) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          disabled={isUpdating}
        >
          <MoreVertical className="h-4 w-4" />
          <span className="sr-only">{t("actions")}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-40 p-2" align="end" sideOffset={4}>
        <div className="flex flex-col gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center"
            onClick={() => {
              onView(doc);
              setOpen(false);
            }}
          >
            {t("view")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center border-green-300 text-green-700 hover:bg-green-50 hover:text-green-800 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-950"
            onClick={() => {
              onApprove(doc);
              setOpen(false);
            }}
          >
            {t("approve")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center border-amber-300 text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-950"
            onClick={() => {
              onSetPending(doc);
              setOpen(false);
            }}
          >
            {t("pending")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => {
              onSetInactive(doc);
              setOpen(false);
            }}
          >
            {t("statuses.inactive")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default function DocumentManagementView() {
  const { t, i18n } = useTranslation();
  const [organizationId, setOrganizationId] = useState<number | null>(null);
  const [docTypeFilter, setDocTypeFilter] = useState<string>("all");
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusModalDoc, setStatusModalDoc] = useState<{
    id: number;
    type: string;
    targetStatus: "approved" | "pending" | "in_active";
  } | null>(null);

  const { organizations } = useOrganizations<Organization>();
  const organizationSelectValue =
    organizationId != null ? String(organizationId) : "all";

  useEffect(() => {
    setPage(1);
  }, [organizationId, docTypeFilter, entityTypeFilter, statusFilter, perPage]);

  const filters = useMemo(
    () => ({
      document_type: docTypeFilter === "all" ? undefined : docTypeFilter,
      status: statusFilter === "all" ? undefined : statusFilter,
      entity_type: entityTypeFilter === "all" ? undefined : entityTypeFilter,
      page,
      per_page: perPage,
    }),
    [docTypeFilter, statusFilter, entityTypeFilter, page, perPage],
  );

  const { data, isLoading, isError, isFetching, refetch } =
    useOrganizationDocumentsAll(organizationId, filters);

  const { getPreviewUrl } = useDocumentPreview();
  const updateStatus = useUpdateDocumentStatus();

  const total = data?.total ?? 0;
  const totalPages = data?.pages ?? 1;
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;

  const documents = useMemo(() => data?.items ?? [], [data?.items]);
  const documentTypes = useMemo(() => {
    const set = new Set(documents.map((d) => d.document_type).filter(Boolean));
    return Array.from(set).sort();
  }, [documents]);

  const handlePreview = async (doc: OrganizationDocument) => {
    try {
      const url = await getPreviewUrl(doc.id);
      if (url) window.open(url, "_blank");
    } catch {
      // Error handled by toast in hook if needed
    }
  };

  const openStatusModal = (
    doc: OrganizationDocument,
    targetStatus: "approved" | "pending" | "in_active",
  ) => {
    setStatusModalDoc({
      id: doc.id,
      type: doc.document_type,
      targetStatus,
    });
    setStatusModalOpen(true);
  };

  const handleApprove = (doc: OrganizationDocument) =>
    openStatusModal(doc, "approved");
  const handleSetPending = (doc: OrganizationDocument) =>
    openStatusModal(doc, "pending");
  const handleSetInactive = (doc: OrganizationDocument) =>
    openStatusModal(doc, "in_active");

  const handleStatusConfirm = (reason: string) => {
    if (!statusModalDoc) return;
    const { id, targetStatus } = statusModalDoc;
    updateStatus.mutate(
      {
        documentId: id,
        status: targetStatus,
        ...(targetStatus === "in_active" && reason
          ? { rejectionReason: reason }
          : {}),
      },
      {
        onSuccess: () => {
          setStatusModalOpen(false);
          setStatusModalDoc(null);
        },
        onError: () => {},
      },
    );
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t("document_management")}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {t("doc_management_description")}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isLoading || isFetching}
          className="h-10"
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
          />
          {isFetching ? t("refreshing") : t("refresh")}
        </Button>
      </div>

      {/* Organization & Filters */}
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="org-select">{t("organization")}</Label>
            <Select
              value={organizationSelectValue}
              onValueChange={(v) =>
                setOrganizationId(v === "all" ? null : Number(v))
              }
            >
              <SelectTrigger id="org-select" className="h-9 w-full">
                <SelectValue placeholder={t("all_organizations")} />
              </SelectTrigger>
              <SelectContent position="popper" sideOffset={4}>
                <SelectItem value="all">{t("all_organizations")}</SelectItem>
                {organizations.map((org) => (
                  <SelectItem key={org.id} value={String(org.id)}>
                    {org.name ?? `${t("organization")} #${org.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-doc-type">{t("type")}</Label>
            <Select value={docTypeFilter} onValueChange={setDocTypeFilter}>
              <SelectTrigger id="filter-doc-type" className="h-9 w-full">
                <SelectValue placeholder={t("all_types")} />
              </SelectTrigger>
              <SelectContent position="popper" sideOffset={4}>
                <SelectItem value="all">{t("all_types")}</SelectItem>
                {documentTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {t(
                      `document_types.${type.toLowerCase().replace(/ /g, "_")}`,
                      { defaultValue: formatDocumentType(type) },
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-entity-type">{t("type")}</Label>
            <Select
              value={entityTypeFilter}
              onValueChange={setEntityTypeFilter}
            >
              <SelectTrigger id="filter-entity-type" className="h-9 w-full">
                <SelectValue placeholder={t("all_entities")} />
              </SelectTrigger>
              <SelectContent position="popper" sideOffset={4}>
                <SelectItem value="all">{t("all_entities")}</SelectItem>
                <SelectItem value="organization">
                  {t("organization")}
                </SelectItem>
                <SelectItem value="driver">{t("driver")}</SelectItem>
                <SelectItem value="truck">{t("truck")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-status">{t("status")}</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger id="filter-status" className="h-9 w-full">
                <SelectValue placeholder={t("all_statuses")} />
              </SelectTrigger>
              <SelectContent position="popper" sideOffset={4}>
                <SelectItem value="all">{t("all_statuses")}</SelectItem>
                <SelectItem value="pending">{t("pending")}</SelectItem>
                <SelectItem value="approved">{t("approve")}</SelectItem>
                <SelectItem value="in_active">{t("inactive")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("type")}</TableHead>
              <TableHead>{t("entity")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("created")}</TableHead>
              <TableHead className="text-right">{t("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !data ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-sm text-muted-foreground"
                >
                  {t("loading_documents")}
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-sm text-destructive"
                >
                  {t("fail_load_documents")}
                </TableCell>
              </TableRow>
            ) : documents.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-sm text-muted-foreground"
                >
                  {t("no_documents_found")}
                </TableCell>
              </TableRow>
            ) : (
              documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <span className="font-medium">
                      {t(
                        `document_types.${doc.document_type.toLowerCase().replace(/ /g, "_")}`,
                        { defaultValue: formatDocumentType(doc.document_type) },
                      )}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <EntityIcon entityType={getEntityType(doc)} />
                      <span className="capitalize">
                        {t(getEntityType(doc))}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={doc.status} />
                  </TableCell>
                  <TableCell>
                    {formatDate(doc.created_at, i18n.language)}
                  </TableCell>
                  <TableCell className="text-right">
                    <DocumentActionsMenu
                      doc={doc}
                      isUpdating={updateStatus.isPending}
                      onView={handlePreview}
                      onApprove={handleApprove}
                      onSetPending={handleSetPending}
                      onSetInactive={handleSetInactive}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        {!isLoading && !isError && documents.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-zinc-200 dark:border-zinc-800 px-4 py-3">
            <div className="text-sm text-muted-foreground">
              {t("showing_pagination", {
                start: (page - 1) * perPage + 1,
                end: Math.min(page * perPage, total),
                total,
              })}
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={!hasPrevPage}
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t("previous")}
                </Button>
                <span className="text-sm">
                  {t("page_info", { page, pages: totalPages })}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={!hasNextPage}
                >
                  {t("next")}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="per-page"
                  className="text-sm text-muted-foreground whitespace-nowrap"
                >
                  {t("per_page")}
                </Label>
                <Select
                  value={String(perPage)}
                  onValueChange={(v) => {
                    setPerPage(Number(v));
                    setPage(1);
                  }}
                >
                  <SelectTrigger id="per-page" className="h-8 min-w-[4.5rem]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" sideOffset={4}>
                    {PER_PAGE_OPTIONS.map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}
      </div>

      <SetStatusModal
        open={statusModalOpen}
        onOpenChange={(open) => {
          setStatusModalOpen(open);
          if (!open) setStatusModalDoc(null);
        }}
        status={statusModalDoc?.targetStatus ?? "approved"}
        documentType={statusModalDoc?.type}
        onConfirm={handleStatusConfirm}
        isLoading={updateStatus.isPending}
      />
    </div>
  );
}

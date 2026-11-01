"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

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

import { OrganizationTable } from "../components/organization-table";
import { OrganizationFormModal } from "../components/organization-form-modal";
import { OrganizationDeleteModal } from "../components/organization-delete-modal";

import {
  useOrganizations,
  type Organization,
  type OrganizationType,
} from "../../hooks/use-organizations";
import { useDeleteOrganization } from "../../hooks/use-delete-organization";

const TYPE_OPTIONS = (
  t: TFunction,
): { value: OrganizationType | "all"; label: string }[] => [
  { value: "all", label: t('all_types') },
  { value: "shipper", label: t('roles.shipper') },
  { value: "transporter", label: t('roles.transporter') },
  { value: "clearing_agent", label: t("org_type_clearing_agent") },
];

function filterOrganizations(
  organizations: Organization[],
  searchQuery: string,
  typeFilter: OrganizationType | "all",
): Organization[] {
  const q = searchQuery.trim().toLowerCase();
  return organizations.filter((org) => {
    const matchesSearch =
      !q ||
      (org.name?.toLowerCase().includes(q) ?? false) ||
      (org.email?.toLowerCase().includes(q) ?? false) ||
      (org.phone?.includes(q) ?? false);
    const matchesType = typeFilter === "all" || org.type === typeFilter;
    return matchesSearch && matchesType;
  });
}

export default function OrganizationManagementView() {
  const { t } = useTranslation();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<OrganizationType | "all">("all");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [orgToDelete, setOrgToDelete] = useState<Organization | null>(null);

  const typeOptions = useMemo(() => TYPE_OPTIONS(t), [t]);

  const { organizations, isLoading, refetch, error } =
    useOrganizations<Organization>();

  const filteredOrganizations = useMemo(
    () => filterOrganizations(organizations, searchQuery, typeFilter),
    [organizations, searchQuery, typeFilter],
  );

  const hasActiveFilters = searchQuery.trim() !== "" || typeFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setTypeFilter("all");
  };

  const deleteMutation = useDeleteOrganization();

  const handleView = (id: number) => {
    router.push(`/dashboard/cs/organizations/${id}`);
  };

  const handleDeleteClick = (org: Organization) => {
    setOrgToDelete(org);
    setDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!orgToDelete) return;
    deleteMutation.mutate(orgToDelete.id, {
      onSuccess: () => {
        setDeleteOpen(false);
        setOrgToDelete(null);
      },
    });
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t('organizations')}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {t('manage_orgs_description')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="h-10"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            {t('refresh')}
          </Button>
          <Button
            onClick={() => setOpen(true)}
            className="h-10 bg-brand-primary hover:bg-brand-primary/90"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('create_org')}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label
              htmlFor="filter-search"
              className="text-muted-foreground text-sm"
            >
              {t('search')}
            </Label>
            <Input
              id="filter-search"
              placeholder={t('org_search_placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="space-y-2">
            <Label
              htmlFor="filter-type"
              className="text-muted-foreground text-sm"
            >
              {t('type')}
            </Label>
            <Select
              value={typeFilter}
              onValueChange={(v) =>
                setTypeFilter(v as OrganizationType | "all")
              }
            >
              <SelectTrigger id="filter-type" className="h-9 w-full">
                <SelectValue placeholder={t('all_types')} />
              </SelectTrigger>
              <SelectContent
                position="popper"
                sideOffset={4}
                collisionPadding={12}
              >
                {typeOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {hasActiveFilters && (
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              {t('clear_filters')}
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-950">
        <OrganizationTable
          data={filteredOrganizations}
          loading={isLoading}
          onView={handleView}
          onDelete={handleDeleteClick}
        />
        {error && (
          <p className="p-4 text-sm text-destructive">
            {t('load_orgs_error')}
          </p>
        )}
      </div>

      {/* Create Modal */}
      <OrganizationFormModal open={open} onClose={() => setOpen(false)} />

      {/* Delete Modal */}
      <OrganizationDeleteModal
        open={deleteOpen}
        organization={orgToDelete}
        isDeleting={deleteMutation.isPending}
        onClose={() => {
          setDeleteOpen(false);
          setOrgToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

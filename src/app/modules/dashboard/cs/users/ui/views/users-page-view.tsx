"use client";

import { useMemo, useState } from "react";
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
import { useUsers } from "../../hooks/use-users";
import type { User, UserStatus, UserType } from "../../server/types";
import { UsersTable } from "../components/users-table";
import { UserRegisterModal } from "../components/user-register-modal";
import { useOrganizations } from "@/app/modules/dashboard/cs/organization/hooks/use-organizations";

const ROLE_OPTIONS: { value: UserType | "all"; label: string }[] = [
  { value: "all", label: "All roles" },
  { value: "admin", label: "Admin" },
  { value: "cs", label: "CS" },
  { value: "shipper", label: "Shipper" },
  { value: "transporter", label: "Transporter" },
];

const STATUS_OPTIONS: { value: UserStatus | "all"; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

function filterUsers(
  users: User[],
  nameQuery: string,
  emailQuery: string,
): User[] {
  const name = nameQuery.trim().toLowerCase();
  const email = emailQuery.trim().toLowerCase();
  if (!name && !email) return users;
  return users.filter((u) => {
    const matchName =
      !name ||
      u.username.toLowerCase().includes(name) ||
      (u.first_name?.toLowerCase().includes(name) ?? false) ||
      (u.last_name?.toLowerCase().includes(name) ?? false) ||
      `${u.first_name ?? ""} ${u.last_name ?? ""}`
        .trim()
        .toLowerCase()
        .includes(name);
    const matchEmail = !email || u.email.toLowerCase().includes(email);
    return matchName && matchEmail;
  });
}

import { useTranslation } from "react-i18next";

export default function UsersPageView() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [nameFilter, setNameFilter] = useState("");
  const [emailFilter, setEmailFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserType | "all">("all");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "all">("all");
  const [organizationFilter, setOrganizationFilter] = useState<number | "all">(
    "all",
  );

  const ROLE_OPTIONS: { value: UserType | "all"; label: string }[] = useMemo(() => [
    { value: "all", label: t('all_roles') },
    { value: "admin", label: t('roles.admin') },
    { value: "cs", label: t('roles.cs') },
    { value: "shipper", label: t('roles.shipper') },
    { value: "transporter", label: t('roles.transporter') },
  ], [t]);

  const STATUS_OPTIONS: { value: UserStatus | "all"; label: string }[] = useMemo(() => [
    { value: "all", label: t('all_statuses') },
    { value: "active", label: t('statuses.active') },
    { value: "inactive", label: t('statuses.inactive') },
  ], [t]);

  const { organizations } = useOrganizations();
  const { data, isLoading, isFetching } = useUsers({
    page,
    per_page: 20,
    organization_id:
      organizationFilter === "all" ? undefined : organizationFilter,
    user_type: roleFilter === "all" ? undefined : roleFilter,
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const filteredUsers = useMemo(
    () => filterUsers(data?.items ?? [], nameFilter, emailFilter),
    [data?.items, nameFilter, emailFilter],
  );

  const hasActiveFilters =
    nameFilter.trim() !== "" ||
    emailFilter.trim() !== "" ||
    roleFilter !== "all" ||
    statusFilter !== "all" ||
    organizationFilter !== "all";

  const clearFilters = () => {
    setNameFilter("");
    setEmailFilter("");
    setRoleFilter("all");
    setStatusFilter("all");
    setOrganizationFilter("all");
    setPage(1);
  };

  const handleServerFilterChange = () => setPage(1);

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">{t('user_management')}</h1>
        <Button onClick={() => setOpen(true)}>{t('register_user')}</Button>
      </div>

      {/* Filters - single row, full width */}
      <div className="flex flex-col gap-4 w-full">
        <div className="grid w-full grid-cols-5 gap-4 items-end">
          <div className="min-w-0 space-y-1.5">
            <Label
              htmlFor="filter-organization"
              className="text-muted-foreground text-sm"
            >
              {t('organization')}
            </Label>
            <Select
              value={
                organizationFilter === "all"
                  ? "all"
                  : String(organizationFilter)
              }
              onValueChange={(v) => {
                setOrganizationFilter(v === "all" ? "all" : parseInt(v, 10));
                handleServerFilterChange();
              }}
            >
              <SelectTrigger id="filter-organization" className="h-9 w-full">
                <SelectValue placeholder={t('all_organizations')} />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                sideOffset={4}
                collisionPadding={12}
              >
                <SelectItem value="all">{t('all_organizations')}</SelectItem>
                {organizations.map((org) => (
                  <SelectItem key={org.id} value={String(org.id)}>
                    {org.name || `${t('organization')} #${org.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label
              htmlFor="filter-name"
              className="text-muted-foreground text-sm"
            >
              {t('name')}
            </Label>
            <Input
              id="filter-name"
              placeholder={t('filter_by_name')}
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label
              htmlFor="filter-email"
              className="text-muted-foreground text-sm"
            >
              {t('email')}
            </Label>
            <Input
              id="filter-email"
              type="email"
              placeholder={t('filter_by_email')}
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label
              htmlFor="filter-role"
              className="text-muted-foreground text-sm"
            >
              {t('role')}
            </Label>
            <Select
              value={roleFilter}
              onValueChange={(v) => {
                setRoleFilter(v as UserType | "all");
                handleServerFilterChange();
              }}
            >
              <SelectTrigger id="filter-role" className="h-9 w-full">
                <SelectValue placeholder={t('all_roles')} />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                sideOffset={4}
                collisionPadding={12}
              >
                {ROLE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label
              htmlFor="filter-status"
              className="text-muted-foreground text-sm"
            >
              {t('status')}
            </Label>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as UserStatus | "all");
                handleServerFilterChange();
              }}
            >
              <SelectTrigger id="filter-status" className="h-9 w-full">
                <SelectValue placeholder={t('all_statuses')} />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                sideOffset={4}
                collisionPadding={12}
              >
                {STATUS_OPTIONS.map((opt) => (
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

      {/* Table: only show full loading when no data (initial load); keep table visible when refetching after filter change */}
      <UsersTable
        users={filteredUsers}
        loading={isLoading && !data}
        isRefetching={isFetching && !!data}
        page={data?.page ?? 1}
        pages={data?.pages ?? 1}
        onPageChange={setPage}
        organizations={organizations}
      />

      <UserRegisterModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

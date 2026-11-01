"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { User } from "../../server/types";

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

import { useTranslation } from "react-i18next";

function UserTypeBadge({ type }: { type: User["user_type"] }) {
  const { t } = useTranslation();
  switch (type) {
    case "admin":
      return <Badge className="bg-emerald-100 text-emerald-700">{t('roles.admin')}</Badge>;
    case "cs":
      return <Badge className="bg-green-100 text-green-700">{t('roles.cs')}</Badge>;
    case "shipper":
      return <Badge className="bg-lime-100 text-lime-700">{t('roles.shipper')}</Badge>;
    case "transporter":
      return <Badge className="bg-teal-100 text-teal-700">{t('roles.transporter')}</Badge>;
    case "clearing_agent":
      return <Badge className="bg-indigo-100 text-indigo-700">{t("role_clearing_agent")}</Badge>;
    case "backoffice":
      return (
        <Badge className="bg-emerald-50 text-emerald-800">Backoffice</Badge>
      );
    default:
      return <Badge variant="outline">{type}</Badge>;
  }
}

function StatusBadge({ status }: { status: User["status"] }) {
  const { t } = useTranslation();
  return status === "active" ? (
    <Badge className="bg-green-600 text-white">{t('statuses.active')}</Badge>
  ) : (
    <Badge className="bg-gray-200 text-gray-700">{t('statuses.inactive')}</Badge>
  );
}

type OrganizationOption = { id: number; name: string | null };

type Props = {
  users: User[];
  loading: boolean;
  isRefetching?: boolean;
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
  /** Optional list to resolve organization_id → name for the Organization column */
  organizations?: OrganizationOption[];
};

export function UsersTable({
  users,
  loading,
  isRefetching = false,
  page,
  pages,
  onPageChange,
  organizations = [],
}: Props) {
  const { t } = useTranslation();
  const orgById: Record<number, string> = Object.fromEntries(
    organizations.map((o: OrganizationOption) => [o.id, o.name || `${t('organization')} #${o.id}`]),
  );
  if (loading) {
    return (
      <div className="rounded-lg border p-6 text-sm text-muted-foreground">
        {t('loading_users')}
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="rounded-lg border p-6 text-sm text-muted-foreground">
        {t('no_ships_found')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ---------------- Table (stays visible; only data updates when refetching) ---------------- */}
      <div
        className={`overflow-x-auto rounded-lg border bg-white shadow-sm transition-opacity ${isRefetching ? "opacity-70" : "opacity-100"}`}
      >
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead>{t('user')}</TableHead>
              <TableHead className="hidden md:table-cell">{t('email')}</TableHead>
              <TableHead className="hidden lg:table-cell">{t('phone')}</TableHead>
              <TableHead className="hidden lg:table-cell">
                {t('organization')}
              </TableHead>
              <TableHead>{t('type')}</TableHead>
              <TableHead>{t('status')}</TableHead>
              <TableHead className="text-right">{t('created')}</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {users.map((u) => (
              <TableRow
                key={u.id}
                className="hover:bg-muted/30 transition-colors"
              >
                {/* User */}
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">{u.username}</span>
                    {(u.first_name || u.last_name) && (
                      <span className="text-xs text-muted-foreground">
                        {u.first_name} {u.last_name}
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Email */}
                <TableCell className="hidden md:table-cell text-sm">
                  {u.email}
                </TableCell>

                {/* Phone */}
                <TableCell className="hidden lg:table-cell text-sm">
                  {u.phone ?? "—"}
                </TableCell>

                {/* Organization */}
                <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                  {u.organization_id != null
                    ? (orgById[u.organization_id] ?? `#${u.organization_id}`)
                    : "—"}
                </TableCell>

                {/* Type */}
                <TableCell><UserTypeBadge type={u.user_type} /></TableCell>

                {/* Status */}
                <TableCell><StatusBadge status={u.status} /></TableCell>

                {/* Created */}
                <TableCell className="text-right text-sm text-muted-foreground">
                  {new Date(u.created_at).toLocaleDateString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ---------------- Pagination ---------------- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {t('page_info', { page, pages })}
        </p>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            {t('previous')}
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => onPageChange(page + 1)}
          >
            {t('next')}
          </Button>
        </div>
      </div>
    </div>
  );
}

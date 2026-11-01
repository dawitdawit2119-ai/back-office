"use client";

import { Eye, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { Organization } from "../../hooks/use-organizations";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function OrganizationTable({
  data,
  loading,
  onView,
  onDelete,
}: {
  data: Organization[];
  loading: boolean;
  onView: (id: number) => void;
  onDelete: (org: Organization) => void;
}) {
  const { t } = useTranslation();

  if (loading) {
    return <div className="p-6 text-sm text-muted-foreground">{t('loading')}</div>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('name')}</TableHead>
          <TableHead>{t('type')}</TableHead>
          <TableHead>{t('email')}</TableHead>
          <TableHead>{t('phone')}</TableHead>
          <TableHead className="text-right">{t('actions')}</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={5}
              className="py-8 text-center text-sm text-muted-foreground"
            >
              {t('no_orgs_found')}
            </TableCell>
          </TableRow>
        ) : (
          data.map((org) => (
            <TableRow key={org.id}>
              <TableCell className="font-medium">{org.name || "—"}</TableCell>
              <TableCell>
                <span className="rounded-full bg-green-100 px-2 py-1 text-xs capitalize">
                  {org.type === "clearing_agent"
                    ? t("org_type_clearing_agent")
                    : t(`org_types.${org.type}`, { defaultValue: org.type })}
                </span>
              </TableCell>
              <TableCell>{org.email || "—"}</TableCell>
              <TableCell>{org.phone || "—"}</TableCell>

              <TableCell className="flex justify-end gap-2">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => onView(org.id)}
                >
                  <Eye className="h-4 w-4" />
                </Button>

                <Button
                  size="icon"
                  variant="ghost"
                  className="text-red-600"
                  onClick={() => onDelete(org)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

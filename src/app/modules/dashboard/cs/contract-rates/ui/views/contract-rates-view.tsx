"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  ChevronLeft,
  ChevronRight,
  FileSignature,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getApiErrorInfo } from "@/app/modules/dashboard/cs/assign-transporter/server/api-error";
import {
  formatDate,
  formatMoney,
} from "@/app/modules/dashboard/cs/assign-transporter/ui/components/format";
import {
  useContractRates,
  useDeleteContractRate,
  useOrganizations,
} from "../../server/hooks";
import {
  CONTAINER_SIZES,
  CONTRACT_STATUSES,
  LOCATIONS,
  type ContractRate,
  type ContractRateFilters,
} from "../../server/types";
import { ContractRateFormDialog } from "../components/contract-rate-form-dialog";
import { locationLabel, sizeLabel } from "../components/labels";

const ALL = "all";

const STATUS_CLASS: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  draft: "bg-zinc-50 text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-300",
  inactive: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  expired: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300",
};

export function ContractRatesView() {
  const { t } = useTranslation("pricing");
  const [page, setPage] = useState(1);
  const perPage = 20;
  const [shipperId, setShipperId] = useState(ALL);
  const [transporterId, setTransporterId] = useState(ALL);
  const [origin, setOrigin] = useState(ALL);
  const [destination, setDestination] = useState(ALL);
  const [size, setSize] = useState(ALL);
  const [status, setStatus] = useState(ALL);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ContractRate | null>(null);
  const [deleting, setDeleting] = useState<ContractRate | null>(null);

  const filters: ContractRateFilters = {
    page,
    per_page: perPage,
    shipper_id: shipperId !== ALL ? Number(shipperId) : undefined,
    transporter_id: transporterId !== ALL ? Number(transporterId) : undefined,
    origin: origin !== ALL ? origin : undefined,
    destination: destination !== ALL ? destination : undefined,
    container_size: size !== ALL ? size : undefined,
    status: status !== ALL ? status : undefined,
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useContractRates(filters);
  const shippers = useOrganizations("shipper");
  const transporters = useOrganizations("transporter");
  const deleteMut = useDeleteContractRate();

  const orgName = useMemo(() => {
    const m = new Map<number, string>();
    (shippers.data ?? []).forEach((o) => m.set(o.id, o.name));
    (transporters.data ?? []).forEach((o) => m.set(o.id, o.name));
    return m;
  }, [shippers.data, transporters.data]);

  const withReset = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setPage(1);
  };

  const pages = data?.pages ?? 1;
  const items = data?.items ?? [];

  return (
    <ProtectedRoute allowedRoles={["cs"]}>
      <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8 min-w-0">
        <div className="space-y-4">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/dashboard/cs" className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400">
                    {t("breadcrumb_dashboard")}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator>
                <ChevronRight className="h-4 w-4" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage>{t("contract_rates")}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-brand-primary/10 dark:bg-brand-primary/20">
                <FileSignature className="h-5 w-5 text-brand-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                  {t("contract_rates")}
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                  {t("contract_rates_description")}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
                <RefreshCw className={cn("h-4 w-4 mr-2", isFetching && "animate-spin")} />
                {t("refresh")}
              </Button>
              <Button
                size="sm"
                className="bg-brand-primary hover:bg-brand-primary/90 text-white"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                {t("cr_create_button")}
              </Button>
            </div>
          </div>
        </div>

        <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm">
          <CardHeader className="pb-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
              <Select value={shipperId} onValueChange={withReset(setShipperId)}>
                <SelectTrigger>
                  <SelectValue placeholder={t("shipper")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("all_shippers")}</SelectItem>
                  {(shippers.data ?? []).map((o) => (
                    <SelectItem key={o.id} value={String(o.id)}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={transporterId} onValueChange={withReset(setTransporterId)}>
                <SelectTrigger>
                  <SelectValue placeholder={t("transporter")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("all_transporters")}</SelectItem>
                  {(transporters.data ?? []).map((o) => (
                    <SelectItem key={o.id} value={String(o.id)}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={origin} onValueChange={withReset(setOrigin)}>
                <SelectTrigger>
                  <SelectValue placeholder={t("origin")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("all_origins")}</SelectItem>
                  {LOCATIONS.map((l) => (
                    <SelectItem key={l} value={l}>
                      {locationLabel(t, l)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={destination} onValueChange={withReset(setDestination)}>
                <SelectTrigger>
                  <SelectValue placeholder={t("destination")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("all_destinations")}</SelectItem>
                  {LOCATIONS.map((l) => (
                    <SelectItem key={l} value={l}>
                      {locationLabel(t, l)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={size} onValueChange={withReset(setSize)}>
                <SelectTrigger>
                  <SelectValue placeholder={t("container_size")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("all_sizes")}</SelectItem>
                  {CONTAINER_SIZES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {sizeLabel(t, s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={withReset(setStatus)}>
                <SelectTrigger>
                  <SelectValue placeholder={t("status")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("all_statuses")}</SelectItem>
                  {CONTRACT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`cr_status_${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : isError ? (
              <p className="py-8 text-center text-sm text-red-600">
                {getApiErrorInfo(error, t("cr_load_failed")).message}
              </p>
            ) : items.length === 0 ? (
              <p className="py-10 text-center text-sm text-zinc-500">{t("cr_empty")}</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("shipper")}</TableHead>
                      <TableHead>{t("transporter")}</TableHead>
                      <TableHead>{t("route")}</TableHead>
                      <TableHead>{t("container_size")}</TableHead>
                      <TableHead className="text-right">{t("price")}</TableHead>
                      <TableHead>{t("validity")}</TableHead>
                      <TableHead>{t("monthly_volume_short")}</TableHead>
                      <TableHead>{t("status")}</TableHead>
                      <TableHead className="text-right">{t("actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">
                          {orgName.get(r.shipper_id) ?? `#${r.shipper_id}`}
                        </TableCell>
                        <TableCell>
                          {r.transporter_id
                            ? orgName.get(r.transporter_id) ?? `#${r.transporter_id}`
                            : <span className="text-zinc-500">{t("any_transporter")}</span>}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {locationLabel(t, r.origin)} → {locationLabel(t, r.destination)}
                        </TableCell>
                        <TableCell>{sizeLabel(t, r.container_size)}</TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="font-semibold">{formatMoney(r.price, r.currency)}</div>
                          <div className="text-[11px] text-zinc-500">{t(`price_unit_${r.price_unit}`)}</div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs">
                          {formatDate(r.valid_from)} – {r.valid_to ? formatDate(r.valid_to) : t("open_ended")}
                        </TableCell>
                        <TableCell className="text-xs">
                          {r.monthly_volume_commitment
                            ? t("volume_per_month", { count: r.monthly_volume_commitment })
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("text-[10px]", STATUS_CLASS[r.status])}>
                            {t(`cr_status_${r.status}`)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0" aria-label={t("actions")}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => {
                                  setEditing(r);
                                  setFormOpen(true);
                                }}
                              >
                                <Pencil className="mr-2 h-4 w-4" />
                                {t("edit")}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-red-600" onClick={() => setDeleting(r)}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                {t("delete")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 pt-4 mt-4 border-t">
              <span className="text-sm text-zinc-500">
                {t("cr_total", { count: data?.total ?? 0 })}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || isFetching}
                  aria-label={t("previous")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-medium">
                  {page} / {Math.max(1, pages)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  disabled={page >= pages || isFetching}
                  aria-label={t("next")}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <ContractRateFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          rate={editing}
          shippers={shippers.data ?? []}
          transporters={transporters.data ?? []}
        />

        <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("cr_delete_title")}</DialogTitle>
              <DialogDescription>
                {deleting &&
                  t("cr_delete_description", {
                    route: `${locationLabel(t, deleting.origin)} → ${locationLabel(t, deleting.destination)}`,
                    shipper: orgName.get(deleting.shipper_id) ?? `#${deleting.shipper_id}`,
                  })}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleting(null)}>
                {t("cancel")}
              </Button>
              <Button
                variant="destructive"
                disabled={deleteMut.isPending}
                onClick={() =>
                  deleting &&
                  deleteMut.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
                }
              >
                {deleteMut.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                {t("delete")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedRoute>
  );
}

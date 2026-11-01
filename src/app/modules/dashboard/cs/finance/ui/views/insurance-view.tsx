"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { financeApi } from "../../lib/api";
import { formatDateTime, formatPercent, MONEY_PATTERN, toNumber } from "../../lib/format";
import { useFinanceMutation, useInsuranceProducts, useOrgNames, useShipInsurances } from "../../lib/hooks";
import {
  INSURANCE_STATUSES,
  type InsuranceProduct,
  type InsuranceProductPayload,
  type InsuranceStatus,
  type ShipInsurance,
  type ShipInsuranceFilters,
} from "../../lib/types";
import {
  ConfirmDialog,
  Field,
  FilterBar,
  MoneyText,
  NativeSelect,
  OrgSelect,
  PageHeader,
  Pager,
  parseId,
  QueryState,
  RefreshButton,
  Section,
  StatusBadge,
  Textarea,
  useNotify,
} from "../components/shared";

type ProductForm = {
  name: string;
  insurer_name: string;
  rate_percent: string;
  min_premium: string;
  max_declared_value: string;
  currency: string;
  description: string;
  terms_url: string;
  active: boolean;
};

const EMPTY_PRODUCT: ProductForm = {
  name: "",
  insurer_name: "",
  rate_percent: "",
  min_premium: "0",
  max_declared_value: "",
  currency: "ETB",
  description: "",
  terms_url: "",
  active: true,
};

function toForm(p: InsuranceProduct): ProductForm {
  return {
    name: p.name,
    insurer_name: p.insurer_name,
    rate_percent: String(p.rate_percent),
    min_premium: String(p.min_premium),
    max_declared_value: p.max_declared_value === null ? "" : String(p.max_declared_value),
    currency: p.currency,
    description: p.description ?? "",
    terms_url: p.terms_url ?? "",
    active: p.active,
  };
}

const RATE_PATTERN = /^\d+(\.\d{1,4})?$/;

function ProductDialog({
  product,
  open,
  onOpenChange,
}: {
  product: InsuranceProduct | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const [form, setForm] = useState<ProductForm>(product ? toForm(product) : EMPTY_PRODUCT);
  const set = (patch: Partial<ProductForm>) => setForm((f) => ({ ...f, ...patch }));

  const save = useFinanceMutation(() => {
    const payload: InsuranceProductPayload = {
      name: form.name.trim(),
      insurer_name: form.insurer_name.trim(),
      rate_percent: form.rate_percent.trim(),
      min_premium: form.min_premium.trim() || "0",
      max_declared_value: form.max_declared_value.trim() || null,
      description: form.description.trim() || null,
      terms_url: form.terms_url.trim() || null,
      active: form.active,
    };
    if (product) return financeApi.updateInsuranceProduct(product.id, payload);
    return financeApi.createInsuranceProduct({ ...payload, currency: form.currency.trim().toUpperCase() });
  });

  const rate = toNumber(form.rate_percent);
  const errors = {
    rate: !RATE_PATTERN.test(form.rate_percent.trim()) || rate <= 0 || rate > 100 ? t("rate_error") : null,
    min: form.min_premium.trim() && !MONEY_PATTERN.test(form.min_premium.trim()) ? t("invalid_amount") : null,
    max:
      form.max_declared_value.trim() &&
      (!MONEY_PATTERN.test(form.max_declared_value.trim()) || toNumber(form.max_declared_value) <= 0)
        ? t("invalid_amount")
        : null,
    currency: !/^[A-Za-z]{3}$/.test(form.currency.trim()) ? t("currency_error") : null,
  };
  const valid = form.name.trim() && form.insurer_name.trim() && !Object.values(errors).some(Boolean);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={product ? t("edit_product_title", { name: product.name }) : t("new_product_title")}
      confirmLabel={t("save")}
      pending={save.isPending}
      confirmDisabled={!valid}
      onConfirm={() =>
        save.mutate(undefined, {
          onSuccess: () => {
            notify.success(product ? "toast_product_updated" : "toast_product_created");
            onOpenChange(false);
          },
          onError: notify.error,
        })
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label={t("product_name")} htmlFor="prod-name">
          <Input id="prod-name" maxLength={255} value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label={t("insurer")} htmlFor="prod-insurer">
          <Input id="prod-insurer" maxLength={255} value={form.insurer_name} onChange={(e) => set({ insurer_name: e.target.value })} />
        </Field>
        <Field label={t("rate_percent")} htmlFor="prod-rate" hint={t("rate_percent_hint")} error={errors.rate}>
          <Input id="prod-rate" inputMode="decimal" value={form.rate_percent} onChange={(e) => set({ rate_percent: e.target.value })} />
        </Field>
        <Field
          label={t("currency")}
          htmlFor="prod-currency"
          hint={product ? t("currency_fixed_hint") : undefined}
          error={errors.currency}
        >
          <Input
            id="prod-currency"
            maxLength={3}
            disabled={!!product}
            value={form.currency}
            onChange={(e) => set({ currency: e.target.value })}
          />
        </Field>
        <Field label={t("min_premium")} htmlFor="prod-min" error={errors.min}>
          <Input id="prod-min" inputMode="decimal" value={form.min_premium} onChange={(e) => set({ min_premium: e.target.value })} />
        </Field>
        <Field label={t("max_declared_value")} htmlFor="prod-max" hint={t("max_declared_value_hint")} error={errors.max}>
          <Input
            id="prod-max"
            inputMode="decimal"
            value={form.max_declared_value}
            onChange={(e) => set({ max_declared_value: e.target.value })}
          />
        </Field>
        <Field label={t("terms_url")} htmlFor="prod-terms" className="sm:col-span-2">
          <Input id="prod-terms" type="url" maxLength={500} value={form.terms_url} onChange={(e) => set({ terms_url: e.target.value })} />
        </Field>
        <Field label={t("description")} htmlFor="prod-desc" className="sm:col-span-2">
          <Textarea id="prod-desc" maxLength={1000} value={form.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <div className="flex items-center gap-2">
          <Checkbox id="prod-active" checked={form.active} onCheckedChange={(v) => set({ active: v === true })} />
          <Label htmlFor="prod-active">{t("active")}</Label>
        </div>
      </div>
    </ConfirmDialog>
  );
}

function ProductsSection() {
  const { t } = useTranslation("finance");
  const { data, isLoading, error, refetch } = useInsuranceProducts();
  const [editing, setEditing] = useState<InsuranceProduct | null>(null);
  const [open, setOpen] = useState(false);
  const [dialogKey, setDialogKey] = useState(0);
  const items = data ?? [];

  const openDialog = (p: InsuranceProduct | null) => {
    setEditing(p);
    setDialogKey((k) => k + 1);
    setOpen(true);
  };

  return (
    <Section
      title={t("insurance_products")}
      actions={
        <Button size="sm" onClick={() => openDialog(null)}>
          <Plus className="mr-2 h-4 w-4" />
          {t("new_product")}
        </Button>
      }
    >
      <QueryState isLoading={isLoading} error={error} isEmpty={items.length === 0} onRetry={() => refetch()}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("product_name")}</TableHead>
              <TableHead>{t("insurer")}</TableHead>
              <TableHead className="text-right">{t("rate_percent")}</TableHead>
              <TableHead className="text-right">{t("min_premium")}</TableHead>
              <TableHead className="text-right">{t("max_declared_value")}</TableHead>
              <TableHead>{t("status")}</TableHead>
              <TableHead>{t("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.name}</TableCell>
                <TableCell>{p.insurer_name}</TableCell>
                <TableCell className="text-right">{formatPercent(p.rate_percent)}</TableCell>
                <TableCell className="text-right">
                  <MoneyText value={p.min_premium} currency={p.currency} />
                </TableCell>
                <TableCell className="text-right">
                  {p.max_declared_value === null ? t("no_limit") : <MoneyText value={p.max_declared_value} currency={p.currency} />}
                </TableCell>
                <TableCell>
                  <StatusBadge status={p.active ? "active" : "disabled"} />
                </TableCell>
                <TableCell>
                  <Button size="sm" variant="outline" onClick={() => openDialog(p)}>
                    <Pencil className="mr-1 h-3 w-3" />
                    {t("edit")}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </QueryState>
      <ProductDialog key={dialogKey} product={editing} open={open} onOpenChange={setOpen} />
    </Section>
  );
}

function ShipInsuranceActions({ ins }: { ins: ShipInsurance }) {
  const { t } = useTranslation("finance");
  const notify = useNotify();
  const [action, setAction] = useState<"policy" | "claimed" | null>(null);
  const [policy, setPolicy] = useState(ins.policy_number ?? "");
  const update = useFinanceMutation((payload: { policy_number?: string; status?: InsuranceStatus }) =>
    financeApi.updateShipInsurance(ins.id, payload),
  );
  if (ins.status === "cancelled") return null;
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => setAction("policy")}>
        {t("set_policy_number")}
      </Button>
      {ins.status === "active" ? (
        <Button size="sm" variant="outline" className="text-orange-700" onClick={() => setAction("claimed")}>
          {t("mark_claimed")}
        </Button>
      ) : null}
      <ConfirmDialog
        open={action === "policy"}
        onOpenChange={(o) => !o && setAction(null)}
        title={t("set_policy_number_title", { id: ins.id })}
        confirmLabel={t("save")}
        pending={update.isPending}
        confirmDisabled={!policy.trim()}
        onConfirm={() =>
          update.mutate(
            { policy_number: policy.trim() },
            {
              onSuccess: () => {
                notify.success("toast_insurance_updated");
                setAction(null);
              },
              onError: notify.error,
            },
          )
        }
      >
        <Field label={t("policy_number")} htmlFor={`policy-${ins.id}`}>
          <Input id={`policy-${ins.id}`} maxLength={100} value={policy} onChange={(e) => setPolicy(e.target.value)} />
        </Field>
      </ConfirmDialog>
      <ConfirmDialog
        open={action === "claimed"}
        onOpenChange={(o) => !o && setAction(null)}
        title={t("mark_claimed_title", { id: ins.id })}
        description={t("mark_claimed_desc")}
        confirmLabel={t("mark_claimed")}
        destructive
        pending={update.isPending}
        onConfirm={() =>
          update.mutate(
            { status: "claimed" },
            {
              onSuccess: () => {
                notify.success("toast_insurance_updated");
                setAction(null);
              },
              onError: notify.error,
            },
          )
        }
      />
    </div>
  );
}

const DEFAULT_FILTERS: ShipInsuranceFilters = { page: 1, per_page: 20 };

function ShipInsurancesSection() {
  const { t } = useTranslation("finance");
  const [filters, setFilters] = useState<ShipInsuranceFilters>(DEFAULT_FILTERS);
  const [shipInput, setShipInput] = useState("");
  const orgName = useOrgNames("shipper");
  const products = useInsuranceProducts();
  const productName = (id: number) => products.data?.find((p) => p.id === id)?.name ?? `#${id}`;
  const { data, isLoading, isFetching, error, refetch } = useShipInsurances(filters);
  const items = data?.items ?? [];
  const update = (patch: Partial<ShipInsuranceFilters>) => setFilters((f) => ({ ...f, ...patch, page: patch.page ?? 1 }));

  return (
    <Section title={t("ship_insurances")} actions={<RefreshButton onClick={() => refetch()} busy={isFetching} />}>
      <div className="space-y-4">
        <FilterBar
          onReset={() => {
            setFilters(DEFAULT_FILTERS);
            setShipInput("");
          }}
        >
          <Field label={t("status")} htmlFor="si-status">
            <NativeSelect
              id="si-status"
              value={filters.status ?? ""}
              onChange={(e) => update({ status: (e.target.value || undefined) as InsuranceStatus | undefined })}
            >
              <option value="">{t("all")}</option>
              {INSURANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status_${s}`)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("shipper")} htmlFor="si-shipper">
            <OrgSelect id="si-shipper" type="shipper" value={filters.shipper_id} onChange={(v) => update({ shipper_id: v })} />
          </Field>
          <Field label={t("ship_id")} htmlFor="si-ship">
            <Input
              id="si-ship"
              inputMode="numeric"
              value={shipInput}
              onChange={(e) => setShipInput(e.target.value)}
              onBlur={() => update({ ship_id: parseId(shipInput) })}
              onKeyDown={(e) => e.key === "Enter" && update({ ship_id: parseId(shipInput) })}
            />
          </Field>
        </FilterBar>
        <QueryState isLoading={isLoading} error={error} isEmpty={items.length === 0} onRetry={() => refetch()}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("id")}</TableHead>
                <TableHead>{t("shipper")}</TableHead>
                <TableHead>{t("ship_id")}</TableHead>
                <TableHead>{t("product")}</TableHead>
                <TableHead className="text-right">{t("declared_value")}</TableHead>
                <TableHead className="text-right">{t("premium")}</TableHead>
                <TableHead>{t("policy_number")}</TableHead>
                <TableHead>{t("status")}</TableHead>
                <TableHead>{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-medium">#{i.id}</TableCell>
                  <TableCell className="max-w-48 truncate">{orgName(i.organization_id)}</TableCell>
                  <TableCell>#{i.ship_id}</TableCell>
                  <TableCell className="text-xs">
                    {productName(i.product_id)}
                    <div className="text-muted-foreground">{formatPercent(i.rate_percent)}</div>
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={i.declared_value} currency={i.currency} />
                  </TableCell>
                  <TableCell className="text-right">
                    <MoneyText value={i.premium} currency={i.currency} className="font-medium" />
                  </TableCell>
                  <TableCell className="text-xs">{i.policy_number ?? "—"}</TableCell>
                  <TableCell>
                    <StatusBadge status={i.status} />
                    {i.activated_at ? <div className="text-xs text-muted-foreground">{formatDateTime(i.activated_at)}</div> : null}
                  </TableCell>
                  <TableCell>
                    <ShipInsuranceActions ins={i} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager
            page={data?.page ?? filters.page}
            pages={data?.pages ?? 1}
            total={data?.total ?? 0}
            busy={isFetching}
            onPage={(page) => update({ page })}
          />
        </QueryState>
      </div>
    </Section>
  );
}

export function InsuranceView() {
  const { t } = useTranslation("finance");
  return (
    <div className="space-y-4">
      <PageHeader title={t("insurance_title")} description={t("insurance_desc")} />
      <ProductsSection />
      <ShipInsurancesSection />
    </div>
  );
}

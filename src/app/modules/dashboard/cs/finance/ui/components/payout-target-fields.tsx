"use client";

import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { useBanks, usePayoutAccounts } from "../../lib/hooks";
import { PAYOUT_METHODS, PAYOUT_PROVIDERS, type PayoutMethod, type PayoutTarget } from "../../lib/types";
import { Field, NativeSelect, Textarea, WarningBox } from "./shared";

export const OVERRIDE_NOTE_MIN = 10;

export type TargetMode = "default" | "account" | "override";

export type TargetState = {
  mode: TargetMode;
  method: PayoutMethod | "";
  provider: string;
  payoutAccountId: string;
  holder: string;
  bankCode: string;
  accountNumber: string;
  phone: string;
  note: string;
};

export const EMPTY_TARGET: TargetState = {
  mode: "default",
  method: "",
  provider: "",
  payoutAccountId: "",
  holder: "",
  bankCode: "",
  accountNumber: "",
  phone: "",
  note: "",
};

/** Returns a translation key describing the first problem, or null when valid. */
export function validateTarget(s: TargetState): string | null {
  if (s.mode === "account" && !s.payoutAccountId) return "target_err_account";
  if (s.mode === "override") {
    if (!s.method || s.method === "cash" || s.method === "mock") return "target_err_override_method";
    if (s.holder.trim().length < 2) return "target_err_holder";
    if (s.method === "bank_transfer" && (!s.bankCode || !s.accountNumber.trim())) return "target_err_bank";
    if (s.method !== "bank_transfer" && !s.phone.trim()) return "target_err_phone";
    if (s.note.trim().length < OVERRIDE_NOTE_MIN) return "target_err_note";
  }
  return null;
}

export function toPayoutTarget(s: TargetState): PayoutTarget {
  const target: PayoutTarget = {
    method: s.method || null,
    provider: s.provider || null,
  };
  if (s.mode === "account") target.payout_account_id = Number(s.payoutAccountId);
  if (s.mode === "override") {
    target.destination =
      s.method === "bank_transfer"
        ? {
            account_holder_name: s.holder.trim(),
            bank_code: s.bankCode,
            account_number: s.accountNumber.replace(/\s+/g, ""),
          }
        : { account_holder_name: s.holder.trim(), phone: s.phone.trim() };
    target.destination_note = s.note.trim();
  }
  return target;
}

export function PayoutTargetFields({
  value,
  onChange,
  transporterId,
  idPrefix,
}: {
  value: TargetState;
  onChange: (next: TargetState) => void;
  /** The single transporter being paid; undefined when several are selected. */
  transporterId: number | undefined;
  idPrefix: string;
}) {
  const { t } = useTranslation("finance");
  const set = (patch: Partial<TargetState>) => onChange({ ...value, ...patch });
  const accounts = usePayoutAccounts(
    { page: 1, per_page: 100, status: "verified", transporter_id: transporterId },
    !!transporterId && value.mode === "account",
  );
  const banks = useBanks();
  const single = !!transporterId;

  return (
    <div className="space-y-4">
      <Field label={t("payout_target")} htmlFor={`${idPrefix}-mode`}>
        <NativeSelect
          id={`${idPrefix}-mode`}
          value={value.mode}
          onChange={(e) => set({ mode: e.target.value as TargetMode })}
        >
          <option value="default">{t("target_default_account")}</option>
          <option value="account" disabled={!single}>
            {t("target_specific_account")}
          </option>
          <option value="override" disabled={!single}>
            {t("target_override")}
          </option>
        </NativeSelect>
      </Field>
      {!single ? <p className="text-xs text-muted-foreground">{t("target_multi_transporter_hint")}</p> : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          label={value.mode === "override" ? t("method_required") : t("method_optional")}
          htmlFor={`${idPrefix}-method`}
          hint={value.mode === "override" ? undefined : t("method_default_hint")}
        >
          <NativeSelect
            id={`${idPrefix}-method`}
            value={value.method}
            onChange={(e) => set({ method: e.target.value as PayoutMethod | "" })}
          >
            <option value="">{t("method_from_account")}</option>
            {PAYOUT_METHODS.map((m) => (
              <option key={m} value={m}>
                {t(`method_${m}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("provider_optional")} htmlFor={`${idPrefix}-provider`} hint={t("provider_hint")}>
          <NativeSelect
            id={`${idPrefix}-provider`}
            value={value.provider}
            onChange={(e) => set({ provider: e.target.value })}
          >
            <option value="">{t("provider_default")}</option>
            {PAYOUT_PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {t(`provider_${p}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      {value.mode === "account" ? (
        <Field label={t("verified_account")} htmlFor={`${idPrefix}-account`}>
          <NativeSelect
            id={`${idPrefix}-account`}
            value={value.payoutAccountId}
            disabled={accounts.isLoading}
            onChange={(e) => set({ payoutAccountId: e.target.value })}
          >
            <option value="">{accounts.isLoading ? t("loading") : t("select_placeholder")}</option>
            {(accounts.data?.items ?? []).map((a) => (
              <option key={a.id} value={a.id}>
                #{a.id} · {t(`method_${a.method}`)} · {a.bank_name ?? ""} {a.account_number_masked ?? a.phone_masked ?? ""} ·{" "}
                {a.account_holder_name}
                {a.is_default ? ` (${t("default")})` : ""}
              </option>
            ))}
          </NativeSelect>
          {accounts.data && accounts.data.items.length === 0 ? (
            <p className="text-xs text-red-600">{t("no_verified_accounts")}</p>
          ) : null}
        </Field>
      ) : null}

      {value.mode === "override" ? (
        <div className="space-y-3 rounded-md border border-dashed p-3">
          <WarningBox>{t("override_warning")}</WarningBox>
          <Field label={t("account_holder_name")} htmlFor={`${idPrefix}-holder`}>
            <Input id={`${idPrefix}-holder`} value={value.holder} onChange={(e) => set({ holder: e.target.value })} />
          </Field>
          {value.method === "bank_transfer" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={t("bank")} htmlFor={`${idPrefix}-bank`}>
                <NativeSelect
                  id={`${idPrefix}-bank`}
                  value={value.bankCode}
                  onChange={(e) => set({ bankCode: e.target.value })}
                >
                  <option value="">{t("select_placeholder")}</option>
                  {(banks.data ?? []).map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t("account_number")} htmlFor={`${idPrefix}-acct`}>
                <Input
                  id={`${idPrefix}-acct`}
                  inputMode="numeric"
                  autoComplete="off"
                  value={value.accountNumber}
                  onChange={(e) => set({ accountNumber: e.target.value })}
                />
              </Field>
            </div>
          ) : (
            <Field label={t("phone")} htmlFor={`${idPrefix}-phone`} hint={t("phone_hint")}>
              <Input
                id={`${idPrefix}-phone`}
                inputMode="tel"
                value={value.phone}
                onChange={(e) => set({ phone: e.target.value })}
              />
            </Field>
          )}
          <Field
            label={t("override_note")}
            htmlFor={`${idPrefix}-note`}
            hint={t("override_note_hint", { min: OVERRIDE_NOTE_MIN, count: value.note.trim().length })}
          >
            <Textarea id={`${idPrefix}-note`} value={value.note} onChange={(e) => set({ note: e.target.value })} />
          </Field>
        </div>
      ) : null}
    </div>
  );
}

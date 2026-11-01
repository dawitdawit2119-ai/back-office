"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export const FINANCE_BASE = "/dashboard/cs/finance";

const TABS = [
  { key: "nav_overview", href: FINANCE_BASE, exact: true },
  { key: "nav_payables", href: `${FINANCE_BASE}/payables` },
  { key: "nav_payouts", href: `${FINANCE_BASE}/payouts` },
  { key: "nav_bank_batches", href: `${FINANCE_BASE}/bank-batches` },
  { key: "nav_payout_accounts", href: `${FINANCE_BASE}/payout-accounts` },
  { key: "nav_fuel_advances", href: `${FINANCE_BASE}/fuel-advances` },
  { key: "nav_invoices", href: `${FINANCE_BASE}/invoices` },
  { key: "nav_credit_terms", href: `${FINANCE_BASE}/credit-terms` },
  { key: "nav_insurance", href: `${FINANCE_BASE}/insurance` },
  { key: "nav_quote_acceptances", href: `${FINANCE_BASE}/quote-acceptances` },
];

export function FinanceNav() {
  const { t } = useTranslation("finance");
  const pathname = usePathname() ?? "";
  return (
    <nav aria-label={t("nav_finance")} className="-mx-1 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-b px-1">
        {TABS.map((tab) => {
          const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-block whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t(tab.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function FinanceShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-5 p-4 md:p-6">
      <FinanceNav />
      {children}
    </div>
  );
}

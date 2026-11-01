"use client";

import { FinanceShell } from "@/app/modules/dashboard/cs/finance/ui/components/finance-nav";

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  return <FinanceShell>{children}</FinanceShell>;
}

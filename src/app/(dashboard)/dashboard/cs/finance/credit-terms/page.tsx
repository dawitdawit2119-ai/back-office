"use client";

import { Suspense } from "react";
import { CreditTermsView } from "@/app/modules/dashboard/cs/finance/ui/views/credit-terms-view";

export default function CreditTermsPage() {
  return (
    <Suspense fallback={null}>
      <CreditTermsView />
    </Suspense>
  );
}

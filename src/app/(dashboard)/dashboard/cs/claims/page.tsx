"use client";

import { Suspense } from "react";
import { ClaimsPageView } from "@/app/modules/dashboard/cs/claims/ui/views/claims-page-view";

export default function ClaimsPage() {
  // useSearchParams (?incident= / ?claim= / ?tab=) needs a Suspense boundary
  return (
    <Suspense fallback={null}>
      <ClaimsPageView />
    </Suspense>
  );
}

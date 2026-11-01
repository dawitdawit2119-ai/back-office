"use client";

import { Suspense } from "react";
import VerificationQueueView from "@/app/modules/dashboard/cs/verification/ui/views/verification-queue-view";

export default function VerificationQueuePage() {
  // useSearchParams (filters kept in the URL) needs a Suspense boundary
  return (
    <Suspense fallback={null}>
      <VerificationQueueView />
    </Suspense>
  );
}

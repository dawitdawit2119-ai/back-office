"use client";

import { Suspense } from "react";
import VerificationReviewView from "@/app/modules/dashboard/cs/verification/ui/views/verification-review-view";

export default function VerificationReviewPage() {
  // ?id=… (query param so the route works with static export) needs a Suspense boundary
  return (
    <Suspense fallback={null}>
      <VerificationReviewView />
    </Suspense>
  );
}

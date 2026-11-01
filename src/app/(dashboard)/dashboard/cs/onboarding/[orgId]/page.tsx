"use client";

import { useParams } from "next/navigation";
import OnboardingDetailView from "@/app/modules/dashboard/cs/onboarding/ui/views/onboarding-detail-view";

export default function OnboardingDetailPage() {
  const params = useParams<{ orgId: string }>();
  return <OnboardingDetailView orgId={Number(params.orgId)} />;
}

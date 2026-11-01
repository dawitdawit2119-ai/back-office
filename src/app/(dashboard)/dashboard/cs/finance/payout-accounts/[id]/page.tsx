"use client";

import { useParams } from "next/navigation";
import { PayoutAccountDetailView } from "@/app/modules/dashboard/cs/finance/ui/views/payout-account-detail-view";

export default function PayoutAccountDetailPage() {
  const params = useParams<{ id: string }>();
  return <PayoutAccountDetailView id={Number(params?.id ?? 0)} />;
}

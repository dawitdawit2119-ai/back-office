"use client";

import { useParams } from "next/navigation";
import { PayoutDetailView } from "@/app/modules/dashboard/cs/finance/ui/views/payout-detail-view";

export default function PayoutDetailPage() {
  const params = useParams<{ id: string }>();
  return <PayoutDetailView id={Number(params?.id ?? 0)} />;
}

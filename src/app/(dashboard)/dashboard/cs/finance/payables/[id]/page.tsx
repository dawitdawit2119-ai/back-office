"use client";

import { useParams } from "next/navigation";
import { PayableDetailView } from "@/app/modules/dashboard/cs/finance/ui/views/payable-detail-view";

export default function PayableDetailPage() {
  const params = useParams<{ id: string }>();
  return <PayableDetailView id={Number(params?.id ?? 0)} />;
}

"use client";

import { useParams } from "next/navigation";
import { BankBatchDetailView } from "@/app/modules/dashboard/cs/finance/ui/views/bank-batch-detail-view";

export default function BankBatchDetailPage() {
  const params = useParams<{ id: string }>();
  return <BankBatchDetailView id={Number(params?.id ?? 0)} />;
}

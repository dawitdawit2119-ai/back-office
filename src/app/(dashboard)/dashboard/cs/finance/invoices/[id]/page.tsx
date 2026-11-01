"use client";

import { useParams } from "next/navigation";
import { InvoiceDetailView } from "@/app/modules/dashboard/cs/finance/ui/views/invoice-detail-view";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  return <InvoiceDetailView id={Number(params?.id ?? 0)} />;
}

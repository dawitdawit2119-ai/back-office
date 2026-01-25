import { ShipmentDetailView } from "@/app/modules/dashboard/cs/assign-transporter/ui/views/shipment-detail-view";

export default async function ShipmentDetailPage({
  params,
}: {
  params: Promise<{ shipmentId: string }>;
}) {
  const { shipmentId } = await params;
  return <ShipmentDetailView shipmentId={shipmentId} />;
}


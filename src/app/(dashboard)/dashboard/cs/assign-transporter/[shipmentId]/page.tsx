import { ShipmentDetailView } from "@/app/modules/dashboard/cs/assign-transporter/ui/views/shipment-detail-view";

export default function ShipmentDetailPage({
  params,
}: {
  params: { shipmentId: string };
}) {
  return <ShipmentDetailView shipmentId={params.shipmentId} />;
}


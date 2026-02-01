import type { ShipItem } from "./types";
import { getMockShipData } from "./mock-data";

/**
 * Transform ShipItem to a format suitable for the UI
 * Uses mock data for origin, destination, and dates when available
 */
export function mapShipItemToShipment(shipItem: ShipItem) {
  const shipData = getMockShipData(shipItem.ship_id);

  return {
    id: shipItem.id.toString(),
    shipId: shipItem.ship_id,
    shipmentNumber: `SH-${shipItem.ship_id}-${shipItem.id}`,
    origin: shipData.origin,
    destination: shipData.destination,
    departureDate: shipData.departureDate,
    arrivalDate: shipData.arrivalDate,
    totalContainers: Array.isArray(shipItem.containers)
      ? shipItem.containers.length
      : 0,
    assignedContainers: shipItem.transporter_id
      ? Array.isArray(shipItem.containers)
        ? shipItem.containers.length
        : 0
      : 0,
    status:
      shipItem.status ||
      (shipItem.transporter_id
        ? "assigned"
        : Number(shipItem.computed_price) > 0
          ? "priced"
          : "price_requested"),
    totalPrice: Number(shipItem.computed_price),
    transporterId: shipItem.transporter_id,
    truckId: shipItem.truck_id,
    driverId: shipItem.driver_id,
    createdAt: shipItem.created_at,
  };
}

export type MappedShipment = ReturnType<typeof mapShipItemToShipment>;

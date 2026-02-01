import { useQuery } from "@tanstack/react-query";
import { getShipContainers } from "../api";

export interface UseShipContainersParams {
  page?: number;
  per_page?: number;
  /** When false, returns only containers not yet assigned on a ship item (price requested) */
  assigned_on_ship_item?: boolean;
}

export const useShipContainers = (
  shipId: string | number,
  params: UseShipContainersParams = {},
) => {
  return useQuery({
    queryKey: ["ship-containers", shipId, params],
    queryFn: () => getShipContainers(shipId, params),
    enabled: !!shipId,
  });
};

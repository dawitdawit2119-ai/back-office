import { useQuery } from "@tanstack/react-query";
import { getShipContainers } from "../api";

export const useShipContainers = (shipId: string | number) => {
    return useQuery({
        queryKey: ["ship-containers", shipId],
        queryFn: () => getShipContainers(shipId),
        enabled: !!shipId,
    });
};

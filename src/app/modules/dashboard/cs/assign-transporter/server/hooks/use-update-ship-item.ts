import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/lib/i18n";
import { updateShipItem } from "../api";
import { getApiErrorInfo } from "../api-error";
import type { ShipItemUpdateRequest } from "../types";

const tp = (key: string) => i18n.t(key, { ns: "pricing" }) as string;

export const useUpdateShipItem = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      shipItemId,
      data,
    }: {
      shipItemId: number;
      data: ShipItemUpdateRequest;
    }) => updateShipItem(shipItemId, data),
    onSuccess: (response) => {
      if (response.status) {
        toast.success(response.success_message || tp("item_updated"));
        queryClient.invalidateQueries({ queryKey: ["ship-items"] });
        queryClient.invalidateQueries({ queryKey: ["ship-containers"] });
      } else {
        toast.error(response.error_message || tp("item_update_failed"));
      }
    },
    onError: (error: Error) => {
      const info = getApiErrorInfo(error, tp("item_update_failed"));
      toast.error(
        info.code === "SHIP_ITEM_RESTRICTED_STATUS"
          ? tp("err_item_restricted")
          : info.message,
      );
    },
  });
};

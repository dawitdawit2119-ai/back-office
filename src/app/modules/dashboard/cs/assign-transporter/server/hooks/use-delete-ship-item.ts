import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/lib/i18n";
import { deleteShipItem } from "../api";
import { getApiErrorInfo } from "../api-error";

const tp = (key: string) => i18n.t(key, { ns: "pricing" }) as string;

export const useDeleteShipItem = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (shipItemId: number) => deleteShipItem(shipItemId),
    onSuccess: () => {
      toast.success(tp("item_removed"));
      queryClient.invalidateQueries({ queryKey: ["ship-items"] });
      queryClient.invalidateQueries({ queryKey: ["ship-containers"] });
      queryClient.invalidateQueries({ queryKey: ["cs-load-offers"] });
    },
    onError: (error: Error) => {
      const info = getApiErrorInfo(error, tp("item_remove_failed"));
      toast.error(
        info.code === "SHIP_ITEM_RESTRICTED_STATUS"
          ? tp("err_item_restricted")
          : info.message,
      );
    },
  });
};

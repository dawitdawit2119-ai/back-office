import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/lib/i18n";
import { confirmShipPrice } from "../api";
import { getApiErrorInfo } from "../api-error";
import { invalidateShipViews } from "./use-marketplace";

const tp = (key: string) => i18n.t(key, { ns: "pricing" }) as string;

export function useConfirmPrice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (shipId: string | number) => confirmShipPrice(shipId),
    onSuccess: (_data, shipId) => {
      toast.success(tp("price_confirmed"));
      // Ship -> priced; open auto offers are cancelled by the backend
      invalidateShipViews(queryClient, shipId);
    },
    onError: (error: unknown, shipId) => {
      const info = getApiErrorInfo(error, tp("confirm_price_failed"));
      if (info.code === "CONTAINERS_NOT_PRICED") {
        toast.error(tp("err_containers_not_priced"));
      } else if (info.code === "INVALID_SHIP_STATUS") {
        toast.error(tp("err_confirm_status"));
        invalidateShipViews(queryClient, shipId);
      } else if (info.code === "NO_CONTAINERS_FOUND") {
        toast.error(tp("err_no_containers"));
      } else {
        toast.error(info.message);
      }
    },
  });
}

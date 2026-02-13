import { useQuery } from "@tanstack/react-query";
import { getTransporterQuotes } from "../api";

export function useTransporterQuotes(
  shipId: string | number,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["transporter-quotes", shipId],
    queryFn: () => getTransporterQuotes(shipId),
    enabled: options?.enabled !== false && !!shipId,
  });
}

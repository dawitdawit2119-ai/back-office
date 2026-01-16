
import { useQuery } from "@tanstack/react-query";
import { getTransporterQuotes } from "../api";
import type { TransporterQuoteResponse } from "../types";

export function useTransporterQuotes(shipId: string | number) {
    return useQuery({
        queryKey: ["transporter-quotes", shipId],
        queryFn: () => getTransporterQuotes(shipId),
        enabled: !!shipId,
    });
}

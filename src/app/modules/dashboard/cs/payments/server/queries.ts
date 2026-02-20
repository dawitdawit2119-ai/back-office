import { apiRequest } from "@/lib/api";
import type { PaginatedPaymentResponse, PaymentFilters } from "./types";

/**
 * CS: List payments with filters
 */
export async function getPayments(params?: PaymentFilters): Promise<PaginatedPaymentResponse> {
    const qs = new URLSearchParams();

    if (params?.page) qs.append("page", String(params.page));
    if (params?.per_page) qs.append("per_page", String(params.per_page));
    if (params?.ship_id) qs.append("ship_id", params.ship_id);
    if (params?.transporter_id) qs.append("transporter_id", params.transporter_id);
    if (params?.confirmation_method) qs.append("confirmation_method", params.confirmation_method);
    if (params?.paid !== undefined) qs.append("paid", String(params.paid));

    return apiRequest<PaginatedPaymentResponse>(
        `/cs/payments${qs.toString() ? `?${qs}` : ""}`,
        { method: "GET" }
    );
}

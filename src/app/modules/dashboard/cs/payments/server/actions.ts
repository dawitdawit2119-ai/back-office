import { apiRequest } from "@/lib/api";

/**
 * CS: Confirm manual payment
 */
export async function confirmPayment(paymentId: number): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(
        `/cs/payments/confirm/${paymentId}`,
        {
            method: "PATCH",
        }
    );
}

"use client";

import React, { useState, useEffect, useCallback } from "react";
import { PaymentFilters } from "../components/payment-filters";
import { PaymentTable } from "../components/payment-table";
import { getPayments } from "../../server/queries";
import { confirmPayment } from "../../server/actions";
import type { PaymentResponse, PaymentFilters as Filters } from "../../server/types";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

export const PaymentsPageView: React.FC = () => {
    const [payments, setPayments] = useState<(PaymentResponse & { isConfirming?: boolean })[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [filters, setFilters] = useState<Filters>({
        page: 1,
        per_page: 20,
        confirmation_method: "manual",
    });

    const fetchData = useCallback(async (background = false) => {
        if (!background) setIsLoading(true);
        try {
            const response = await getPayments({ ...filters, page });
            setPayments(response.items);
            setTotal(response.total);
            setPages(response.pages);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Failed to fetch payments";
            toast.error(message);
        } finally {
            if (!background) setIsLoading(false);
        }
    }, [filters, page]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleFilterChange = (newFilters: Filters) => {
        setFilters(newFilters);
        setPage(1); // Reset to first page on filter change
    };

    const handleConfirm = async (id: number) => {
        // Store current state for rollback
        const previousPayments = [...payments];

        // Optimistically update the payment status and set confirming state
        setPayments(current =>
            current.map(p =>
                p.id === id ? { ...p, paid: true, confirmation_method: "system", isConfirming: true } : p
            )
        );

        try {
            await confirmPayment(id);
            toast.success("Payment confirmed successfully");
            // Background refresh to sync with server
            await fetchData(true);
        } catch (error: unknown) {
            // Rollback on error
            setPayments(previousPayments);
            const message = error instanceof Error ? error.message : "Failed to confirm payment";
            toast.error(message);
        } finally {
            // Ensure confirming state is cleared
            setPayments(current =>
                current.map(p =>
                    p.id === id ? { ...p, isConfirming: false } : p
                )
            );
        }
    };

    return (
        <div className="space-y-6 p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Payment Management</h1>
                    <p className="text-muted-foreground">
                        Monitor and confirm customer payments for WeTruck platform.
                    </p>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fetchData()}
                    className="w-fit"
                    disabled={isLoading}
                >
                    <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                    Refresh
                </Button>
            </div>

            <PaymentFilters filters={filters} onFilterChange={handleFilterChange} />

            <PaymentTable
                payments={payments}
                onConfirm={handleConfirm}
                isLoading={isLoading}
            />

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 pt-4 border-t border-slate-100">
                <div className="text-sm text-slate-500 font-medium order-2 sm:order-1">
                    Showing <span className="font-bold text-slate-900">{payments.length}</span> of{" "}
                    <span className="font-bold text-slate-900">{total}</span> payments
                </div>
                <div className="flex items-center space-x-3 order-1 sm:order-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1 || isLoading}
                        className="h-9 w-9 p-0 rounded-full border-slate-200"
                    >
                        <ChevronLeft className="h-5 w-5 text-slate-600" />
                    </Button>
                    <div className="text-sm font-bold text-slate-900 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                        <span className="sm:hidden">Page </span> {page} <span className="text-slate-400 mx-1">/</span> {pages}
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.min(pages, p + 1))}
                        disabled={page === pages || isLoading}
                        className="h-9 w-9 p-0 rounded-full border-slate-200"
                    >
                        <ChevronRight className="h-5 w-5 text-slate-600" />
                    </Button>
                </div>
            </div>
        </div>
    );
};

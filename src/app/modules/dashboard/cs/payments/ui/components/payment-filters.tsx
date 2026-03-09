"use client";

import React from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { PaymentFilters as Filters } from "../../server/types";

interface PaymentFiltersProps {
    onFilterChange: (filters: Filters) => void;
    filters: Filters;
}

export const PaymentFilters: React.FC<PaymentFiltersProps> = ({
    onFilterChange,
    filters,
}) => {
    const handleChange = (key: string, value: string | boolean | undefined) => {
        onFilterChange({ ...filters, [key]: value });
    };

    return (
        <div className="grid grid-cols-2 md:flex md:flex-wrap gap-2 mb-4">
            <Select
                value={filters.confirmation_method || "all"}
                onValueChange={(v) => handleChange("confirmation_method", v === "all" ? undefined : v)}
            >
                <SelectTrigger className="w-full md:w-[140px] h-9">
                    <SelectValue placeholder="Confirmation" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Methods</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                </SelectContent>
            </Select>

            <Select
                value={filters.paid === undefined ? "all" : String(filters.paid)}
                onValueChange={(v) =>
                    handleChange("paid", v === "all" ? undefined : v === "true")
                }
            >
                <SelectTrigger className="w-full md:w-[120px] h-9">
                    <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="true">Paid</SelectItem>
                    <SelectItem value="false">Unpaid</SelectItem>
                </SelectContent>
            </Select>
        </div>
    );
};

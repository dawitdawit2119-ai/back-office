"use client";

import React from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Clock, AlertCircle, Eye, Loader2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { PaymentResponse } from "../../server/types";

interface PaymentTableProps {
    payments: (PaymentResponse & { isConfirming?: boolean })[];
    onConfirm: (id: number) => Promise<void>;
    isLoading: boolean;
}

export const PaymentTable: React.FC<PaymentTableProps> = ({
    payments,
    onConfirm,
    isLoading,
}) => {
    const [selectedPaymentId, setSelectedPaymentId] = React.useState<number | null>(null);
    const [isConfirming, setIsConfirming] = React.useState(false);

    const handleConfirm = async () => {
        if (selectedPaymentId === null) return;
        setIsConfirming(true);
        try {
            // Close modal immediately for a smoother experience
            const id = selectedPaymentId;
            setSelectedPaymentId(null);
            await onConfirm(id);
        } finally {
            setIsConfirming(false);
        }
    };

    const getStatusBadge = (payment: PaymentResponse & { isConfirming?: boolean }) => {
        if (payment.isConfirming) {
            return (
                <Badge className="bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-50 animate-pulse">
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Confirming...
                </Badge>
            );
        }
        if (payment.paid) {
            return (
                <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> Paid
                </Badge>
            );
        }
        if (payment.confirmation_method === "manual") {
            return (
                <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100">
                    <Clock className="mr-1 h-3 w-3" /> Awaiting Confirmation
                </Badge>
            );
        }
        return (
            <Badge className="bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-100">
                <AlertCircle className="mr-1 h-3 w-3" /> Pending
            </Badge>
        );
    };

    const getMethodBadge = (method: string) => {
        const isManual = method === "manual";
        return (
            <Badge
                variant="secondary"
                className={isManual ? "bg-blue-50 text-blue-700" : "bg-purple-50 text-purple-700"}
            >
                {method.charAt(0).toUpperCase() + method.slice(1)}
            </Badge>
        );
    };

    const formatDate = (payment: PaymentResponse) => {
        const dateString = payment.created_at || payment.manual_payment_details?.date;
        if (!dateString) return "--";
        const date = new Date(dateString);
        return isNaN(date.getTime()) ? "--" : date.toLocaleDateString();
    };

    return (
        <div className="space-y-4">
            {/* Mobile Card View */}
            <div className="grid grid-cols-1 gap-4 md:hidden">
                {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                        <div key={`mobile-skeleton-${i}`} className="bg-white rounded-lg border border-slate-200 p-4 space-y-4 shadow-sm">
                            <div className="flex justify-between items-start">
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-20" />
                                    <Skeleton className="h-3 w-32" />
                                </div>
                                <div className="space-y-2 flex flex-col items-end">
                                    <Skeleton className="h-4 w-16" />
                                    <Skeleton className="h-5 w-24" />
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Skeleton className="h-6 w-24" />
                                <Skeleton className="h-6 w-24" />
                            </div>
                            <div className="flex gap-2 pt-2">
                                <Skeleton className="h-8 flex-1" />
                            </div>
                        </div>
                    ))
                ) : payments.length === 0 ? (
                    <div className="p-8 text-center bg-white rounded-lg border">No payments found.</div>
                ) : (
                    payments.map((payment) => (
                        <div key={payment.id} className="bg-white rounded-lg border border-slate-200 p-4 space-y-4 shadow-sm">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="text-sm font-semibold text-slate-900 leading-none mb-1">
                                        #{payment.id}
                                    </div>
                                    <div className="text-[10px] text-slate-400">
                                        {formatDate(payment)}
                                    </div>
                                    <div className="text-xs text-slate-500 capitalize mt-1">
                                        {payment.payment_type}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-bold text-slate-900">
                                        {payment.total} ETB
                                    </div>
                                    {getMethodBadge(payment.confirmation_method)}
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {getStatusBadge(payment)}
                                <Badge variant="outline" className="text-[10px] capitalize">
                                    {payment.payment_method.replace("_", " ")}
                                </Badge>
                            </div>

                            <div className="flex gap-2 pt-2">
                                <Button
                                    size="sm"
                                    className="flex-1 h-8 text-xs bg-brand-primary hover:bg-brand-primary/90"
                                    onClick={() => setSelectedPaymentId(payment.id)}
                                >
                                    <Eye className="mr-2 h-3 w-3" /> View Details
                                </Button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block rounded-md border bg-white overflow-hidden shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-slate-50/50">
                            <TableHead className="w-[80px] font-semibold text-slate-900">ID</TableHead>
                            <TableHead className="font-semibold text-slate-900">Type</TableHead>
                            <TableHead className="font-semibold text-slate-900">Amount</TableHead>
                            <TableHead className="font-semibold text-slate-900">Method</TableHead>
                            <TableHead className="font-semibold text-slate-900 w-[200px]">Status</TableHead>
                            <TableHead className="font-semibold text-slate-900">Confirmation</TableHead>
                            <TableHead className="text-right font-semibold text-slate-900">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={`desktop-skeleton-${i}`}>
                                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-28 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : payments.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-32 text-center text-slate-500">
                                    No payments found matching your criteria.
                                </TableCell>
                            </TableRow>
                        ) : (
                            payments.map((payment) => (
                                <TableRow key={payment.id} className="hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="font-medium text-slate-900">#{payment.id}</TableCell>
                                    <TableCell className="capitalize text-slate-600 font-medium">{payment.payment_type}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <span className="font-bold text-slate-900">{payment.total}</span>
                                            <span className="text-[10px] font-semibold text-slate-400">ETB</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="capitalize text-slate-600">
                                        <Badge variant="outline" className="font-normal border-slate-200">
                                            {payment.payment_method.replace("_", " ")}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="w-[200px]">{getStatusBadge(payment)}</TableCell>
                                    <TableCell>{getMethodBadge(payment.confirmation_method)}</TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            size="sm"
                                            className="h-8 px-3 bg-brand-primary hover:bg-brand-primary/90 font-medium"
                                            onClick={() => setSelectedPaymentId(payment.id)}
                                        >
                                            <Eye className="mr-2 h-4 w-4" /> View
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Payment Details Dialog */}
            <Dialog
                open={selectedPaymentId !== null}
                onOpenChange={(open) => {
                    if (!open) setSelectedPaymentId(null);
                }}
            >
                <DialogContent className="sm:max-w-[450px]">
                    {selectedPaymentId !== null && (
                        <>
                            {(() => {
                                const payment = payments.find(p => p.id === selectedPaymentId);
                                if (!payment) return null;
                                return (
                                    <>
                                        <DialogHeader>
                                            <div className="flex items-center justify-between">
                                                <DialogTitle className="text-xl">Payment Details</DialogTitle>
                                                {getStatusBadge(payment)}
                                            </div>
                                            <DialogDescription>
                                                Complete information for payment <span className="font-bold">#{payment.id}</span>
                                            </DialogDescription>
                                        </DialogHeader>

                                        <div className="space-y-4 my-2">
                                            <div className="bg-slate-50 rounded-lg p-4 space-y-3">
                                                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                                                    <span className="text-slate-500 text-sm">Amount</span>
                                                    <span className="font-bold text-lg">{payment.total} ETB</span>
                                                </div>
                                                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                                                    <span className="text-slate-500 text-sm">Payment Type</span>
                                                    <span className="text-sm capitalize font-medium">{payment.payment_type}</span>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-slate-500 text-sm">Created At</span>
                                                    <span className="text-sm">{formatDate(payment)}</span>
                                                </div>
                                            </div>

                                            {payment.manual_payment_details ? (
                                                <div className="border border-slate-200 rounded-lg p-4 space-y-3">
                                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Manual Payment Info</h3>
                                                    <div className="grid grid-cols-1 gap-3">
                                                        <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                                            <span className="text-slate-500 text-[13px]">Reference ID</span>
                                                            <span className="font-mono text-[13px] text-right">{payment.manual_payment_details.reference_id || "--"}</span>
                                                        </div>
                                                        <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                                            <span className="text-slate-500 text-[13px]">Date</span>
                                                            <span className="text-[13px] text-right">{payment.manual_payment_details.date || "--"}</span>
                                                        </div>
                                                        {payment.manual_payment_details.reference_url && (
                                                            <div className="flex justify-between items-start border-b border-slate-100 pb-2">
                                                                <span className="text-slate-500 text-[13px]">Receipt URL</span>
                                                                <a
                                                                    href={payment.manual_payment_details.reference_url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="text-[13px] text-blue-600 hover:underline text-right break-all"
                                                                >
                                                                    View Receipt <Eye className="inline h-3 w-3 ml-1" />
                                                                </a>
                                                            </div>
                                                        )}
                                                        <div className="space-y-1 pt-1">
                                                            <span className="text-slate-500 text-[13px]">Note</span>
                                                            <p className="text-[13px] bg-slate-50 p-2 rounded text-slate-700 italic">
                                                                {payment.manual_payment_details.note || "No notes provided."}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="bg-slate-50 rounded-lg p-4 text-center">
                                                    <span className="text-slate-400 text-sm">No manual payment details available.</span>
                                                </div>
                                            )}
                                        </div>

                                        <DialogFooter className="gap-2 sm:gap-0 mt-4">
                                            <Button
                                                variant="outline"
                                                onClick={() => setSelectedPaymentId(null)}
                                                disabled={isConfirming}
                                                className="flex-1"
                                            >
                                                Back
                                            </Button>
                                            {payment.confirmation_method === "manual" && !payment.paid && (
                                                <Button
                                                    onClick={handleConfirm}
                                                    disabled={isConfirming}
                                                    className="flex-1 bg-brand-primary hover:bg-brand-primary/90 font-semibold"
                                                >
                                                    {isConfirming ? "Confirming..." : "Confirm Payment"}
                                                </Button>
                                            )}
                                        </DialogFooter>
                                    </>
                                );
                            })()}
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );

};

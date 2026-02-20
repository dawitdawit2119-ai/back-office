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
import { CheckCircle2, Clock, AlertCircle, Eye } from "lucide-react";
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
    payments: PaymentResponse[];
    onConfirm: (id: number) => Promise<void>;
    isLoading: boolean;
}

export const PaymentTable: React.FC<PaymentTableProps> = ({
    payments,
    onConfirm,
    isLoading,
}) => {
    const [confirmingId, setConfirmingId] = React.useState<number | null>(null);
    const [isConfirming, setIsConfirming] = React.useState(false);

    const handleConfirm = async () => {
        if (confirmingId === null) return;
        setIsConfirming(true);
        try {
            await onConfirm(confirmingId);
            setConfirmingId(null);
        } finally {
            setIsConfirming(false);
        }
    };

    const getStatusBadge = (payment: PaymentResponse) => {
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
                            <div className="bg-slate-50 rounded p-2 space-y-2">
                                <Skeleton className="h-3 w-full" />
                                <Skeleton className="h-3 w-3/4" />
                            </div>
                            <div className="flex gap-2 pt-2">
                                <Skeleton className="h-8 flex-1" />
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

                            {(payment.transaction_receipt || payment.manual_payment_details?.reference_id) ? (
                                <div className="bg-slate-50 rounded p-2 text-[10px] space-y-1">
                                    {payment.transaction_receipt && (
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Receipt:</span>
                                            <span className="font-medium">{payment.transaction_receipt}</span>
                                        </div>
                                    )}
                                    {payment.manual_payment_details?.reference_id && (
                                        <div className="flex justify-between">
                                            <span className="text-slate-500">Reference:</span>
                                            <span className="font-mono">{payment.manual_payment_details.reference_id}</span>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-[10px] text-slate-400 px-1">
                                    Reference: --
                                </div>
                            )}

                            <div className="flex gap-2 pt-2">
                                {payment.manual_payment_details?.reference_url && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 h-8 text-xs"
                                        asChild
                                    >
                                        <a
                                            href={payment.manual_payment_details.reference_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <Eye className="mr-2 h-3 w-3" /> View Receipt
                                        </a>
                                    </Button>
                                )}
                                {payment.confirmation_method === "manual" && !payment.paid && (
                                    <Button
                                        size="sm"
                                        className="flex-1 h-8 text-xs bg-brand-primary hover:bg-brand-primary/90"
                                        onClick={() => setConfirmingId(payment.id)}
                                    >
                                        Confirm
                                    </Button>
                                )}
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
                            <TableHead className="font-semibold text-slate-900">Date</TableHead>
                            <TableHead className="font-semibold text-slate-900">Type</TableHead>
                            <TableHead className="font-semibold text-slate-900">Amount</TableHead>
                            <TableHead className="font-semibold text-slate-900">Method</TableHead>
                            <TableHead className="font-semibold text-slate-900">Status</TableHead>
                            <TableHead className="font-semibold text-slate-900">Confirmation</TableHead>
                            <TableHead className="font-semibold text-slate-900">Reference</TableHead>
                            <TableHead className="text-right font-semibold text-slate-900">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={`desktop-skeleton-${i}`}>
                                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-28 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                                    <TableCell><Skeleton className="h-10 w-32" /></TableCell>
                                    <TableCell className="text-right"><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                                </TableRow>
                            ))
                        ) : payments.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={9} className="h-32 text-center text-slate-500">
                                    No payments found matching your criteria.
                                </TableCell>
                            </TableRow>
                        ) : (
                            payments.map((payment) => (
                                <TableRow key={payment.id} className="hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="font-medium text-slate-900">#{payment.id}</TableCell>
                                    <TableCell className="text-slate-600 text-sm">
                                        {formatDate(payment)}
                                    </TableCell>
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
                                    <TableCell>{getStatusBadge(payment)}</TableCell>
                                    <TableCell>{getMethodBadge(payment.confirmation_method)}</TableCell>
                                    <TableCell>
                                        <div className="text-[11px] space-y-1 max-w-[150px]">
                                            {payment.transaction_receipt ? (
                                                <div className="text-slate-500 truncate" title={payment.transaction_receipt}>
                                                    <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 mr-1">RCPT:</span>
                                                    {payment.transaction_receipt}
                                                </div>
                                            ) : payment.manual_payment_details?.reference_id ? null : (
                                                <span className="text-slate-400">--</span>
                                            )}
                                            {payment.manual_payment_details?.reference_id && (
                                                <div className="font-mono bg-slate-100/80 px-1.5 py-0.5 rounded text-slate-700 truncate" title={payment.manual_payment_details.reference_id}>
                                                    <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 mr-1">REF:</span>
                                                    {payment.manual_payment_details.reference_id}
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-1">
                                            {payment.manual_payment_details?.reference_url && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-slate-500 hover:text-slate-900"
                                                    asChild
                                                    title="View Receipt"
                                                >
                                                    <a
                                                        href={payment.manual_payment_details.reference_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </a>
                                                </Button>
                                            )}
                                            {payment.confirmation_method === "manual" && !payment.paid && (
                                                <Button
                                                    size="sm"
                                                    className="h-8 px-3 bg-brand-primary hover:bg-brand-primary/90 font-medium"
                                                    onClick={() => setConfirmingId(payment.id)}
                                                >
                                                    Confirm
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Unified Confirmation Dialog */}
            <Dialog
                open={confirmingId !== null}
                onOpenChange={(open) => {
                    if (!open) setConfirmingId(null);
                }}
            >
                <DialogContent className="sm:max-w-[400px]">
                    {confirmingId !== null && (
                        <>
                            {(() => {
                                const payment = payments.find(p => p.id === confirmingId);
                                if (!payment) return null;
                                return (
                                    <>
                                        <DialogHeader>
                                            <DialogTitle className="text-xl">Confirm Payment</DialogTitle>
                                            <DialogDescription>
                                                Are you sure you want to confirm payment <span className="font-bold">#{payment.id}</span>? This action is irreversible.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="py-6 space-y-4 bg-slate-50 rounded-lg p-4 my-2">
                                            <div className="flex justify-between items-center border-b pb-2">
                                                <span className="text-slate-500 text-sm">Amount</span>
                                                <span className="font-bold text-lg">{payment.total} ETB</span>
                                            </div>
                                            <div className="flex justify-between items-center border-b pb-2">
                                                <span className="text-slate-500 text-sm">Reference</span>
                                                <span className="font-mono text-xs">{payment.manual_payment_details?.reference_id || "--"}</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-slate-500 text-sm">Date</span>
                                                <span className="text-sm">{payment.manual_payment_details?.date || "--"}</span>
                                            </div>
                                        </div>
                                        <DialogFooter className="gap-2 sm:gap-0">
                                            <Button
                                                variant="outline"
                                                onClick={() => setConfirmingId(null)}
                                                disabled={isConfirming}
                                                className="flex-1"
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                onClick={handleConfirm}
                                                disabled={isConfirming}
                                                className="flex-1 bg-brand-primary hover:bg-brand-primary/90 font-semibold"
                                            >
                                                {isConfirming ? "Confirming..." : "Confirm Payment"}
                                            </Button>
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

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
    DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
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
    const { t, i18n } = useTranslation();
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
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" /> {t("confirming")}
                </Badge>
            );
        }
        if (payment.paid) {
            return (
                <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> {t("paid")}
                </Badge>
            );
        }
        if (payment.confirmation_method === "manual") {
            return (
                <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100">
                    <Clock className="mr-1 h-3 w-3" /> {t("awaiting_confirmation")}
                </Badge>
            );
        }
        return (
            <Badge className="bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-100">
                <AlertCircle className="mr-1 h-3 w-3" /> {t("pending")}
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
                {t(method)}
            </Badge>
        );
    };

    const formatDate = (payment: PaymentResponse) => {
        const dateString = payment.created_at || payment.manual_payment_details?.date;
        if (!dateString) return "--";
        const date = new Date(dateString);
        return isNaN(date.getTime()) ? "--" : date.toLocaleDateString('en-US');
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
                    <div className="p-8 text-center bg-white rounded-lg border">{t("no_payments_found")}</div>
                ) : (
                    payments.map((payment) => (
                        <div key={payment.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 shadow-sm active:bg-slate-50 transition-colors">
                            <div className="flex justify-between items-start gap-4">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-sm font-bold text-slate-900 leading-none">
                                            #{payment.id}
                                        </span>
                                        {getMethodBadge(payment.confirmation_method)}
                                    </div>
                                    <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                                        {formatDate(payment)}
                                    </div>
                                    <div className="text-xs text-slate-600 font-medium capitalize mt-1.5 flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                        {t(`payment_types.${payment.payment_type.toLowerCase().replace(/ /g, "_")}`, { defaultValue: payment.payment_type })}
                                    </div>
                                </div>
                                <div className="text-right shrink-0">
                                    <div className="text-base font-black text-slate-900">
                                        {payment.total_str || payment.total} <span className="text-[10px] font-bold text-slate-400">ETB</span>
                                    </div>
                                    <div className="mt-1 flex flex-col items-end gap-1">
                                        <Badge variant="outline" className="text-[10px] h-5 px-1.5 font-bold uppercase border-slate-200 bg-slate-50 text-slate-600">
                                            {t(`payment_methods.${payment.payment_method}`, { defaultValue: payment.payment_method.replace("_", " ") })}
                                        </Badge>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-50">
                                {getStatusBadge(payment)}
                                <Button
                                    size="sm"
                                    className="h-8 px-3 text-xs font-bold bg-brand-primary hover:bg-brand-primary/90 text-white shadow-sm shadow-brand-primary/10"
                                    onClick={() => setSelectedPaymentId(payment.id)}
                                >
                                    {t("view")} <Eye className="ml-2 h-3.5 w-3.5" />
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
                            <TableHead className="w-[80px] font-semibold text-slate-900">{t("id")}</TableHead>
                            <TableHead className="font-semibold text-slate-900">{t("type")}</TableHead>
                            <TableHead className="font-semibold text-slate-900">{t("amount")}</TableHead>
                            <TableHead className="font-semibold text-slate-900">{t("method")}</TableHead>
                            <TableHead className="font-semibold text-slate-900 w-[200px]">{t("status")}</TableHead>
                            <TableHead className="font-semibold text-slate-900">{t("confirmation")}</TableHead>
                            <TableHead className="text-right font-semibold text-slate-900">{t("actions")}</TableHead>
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
                                    {t("no_payments_criteria")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            payments.map((payment) => (
                                <TableRow key={payment.id} className="hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="font-medium text-slate-900">#{payment.id}</TableCell>
                                    <TableCell className="capitalize text-slate-600 font-medium">{t(`payment_types.${payment.payment_type.toLowerCase().replace(/ /g, "_")}`, { defaultValue: payment.payment_type })}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <span className="font-bold text-slate-900">{payment.total_str || payment.total}</span>
                                            <span className="text-[10px] font-semibold text-slate-400">ETB</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="capitalize text-slate-600">
                                        <Badge variant="outline" className="font-normal border-slate-200">
                                            {t(`payment_methods.${payment.payment_method}`, { defaultValue: payment.payment_method.replace("_", " ") })}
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
                                            <Eye className="mr-2 h-4 w-4" /> {t("view")}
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
                <DialogContent className="w-[95%] max-w-[400px] p-0 rounded-2xl overflow-hidden flex flex-col max-h-[85vh] shadow-2xl">
                    {selectedPaymentId !== null && (
                        <>
                            {(() => {
                                const payment = payments.find(p => p.id === selectedPaymentId);
                                if (!payment) return null;
                                return (
                                    <>
                                        <div className="px-5 py-4 border-b border-slate-100 bg-white shrink-0">
                                            <div className="flex items-center justify-between mb-1.5">
                                                <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">{t("payment_details")}</DialogTitle>
                                                {getStatusBadge(payment)}
                                            </div>
                                            <DialogDescription className="text-slate-500 font-medium text-[12px]">
                                                {t("details_for")} <span className="text-slate-900 font-bold">#{payment.id}</span>
                                            </DialogDescription>
                                        </div>

                                        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-5 scrollbar-thin scrollbar-thumb-slate-200">
                                            <div className="bg-slate-50 rounded-xl p-4 space-y-3 border border-slate-100">
                                                <div className="flex justify-between items-center border-b border-slate-200 pb-2.5">
                                                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">{t("subtotal")}</span>
                                                    <span className="font-bold text-sm text-slate-700">{(Number(payment.total) - Number(payment.vat)).toFixed(2)} ETB</span>
                                                </div>
                                                <div className="flex justify-between items-center border-b border-slate-200 pb-2.5">
                                                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">{t("vat")}</span>
                                                    <span className="font-bold text-sm text-slate-700">{payment.vat_str || payment.vat} ETB</span>
                                                </div>
                                                <div className="flex justify-between items-center border-b border-slate-200 pb-2.5">
                                                    <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">{t("total")}</span>
                                                    <span className="font-black text-xl text-brand-primary tracking-tight">{payment.total_str || payment.total} ETB</span>
                                                </div>
                                                <div className="flex justify-between items-center border-b border-slate-200 pb-2.5 text-xs">
                                                    <span className="text-slate-500 font-bold uppercase tracking-wider">{t("type")}</span>
                                                    <span className="capitalize font-black text-slate-900 bg-white px-2 py-0.5 rounded shadow-sm border border-slate-100">{t(`payment_types.${payment.payment_type.toLowerCase().replace(/ /g, "_")}`, { defaultValue: payment.payment_type })}</span>
                                                </div>
                                                {payment.transaction_receipt && (
                                                    <div className="flex justify-between items-center border-b border-slate-200 pb-2.5 text-xs">
                                                        <span className="text-slate-500 font-bold uppercase tracking-wider">{t("receipt_id")}</span>
                                                        <span className="font-mono bg-white border border-slate-100 px-2 py-0.5 rounded shadow-sm text-slate-900 font-bold">{payment.transaction_receipt}</span>
                                                    </div>
                                                )}
                                                <div className="flex justify-between items-center pt-0.5 text-xs">
                                                    <span className="text-slate-500 font-bold uppercase tracking-wider">{t("date")}</span>
                                                    <span className="font-black text-slate-900">{formatDate(payment)}</span>
                                                </div>
                                            </div>

                                            {/* Receipt Section */}
                                            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white shadow-sm">
                                                <h3 className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400">{t("associated_documents")}</h3>
                                                <div className="flex flex-col gap-2">
                                                    <Button
                                                        asChild
                                                        variant="default"
                                                        size="default"
                                                        className="w-full bg-brand-primary hover:bg-brand-primary/90 text-white text-xs h-10 font-bold shrink-0 shadow-md shadow-brand-primary/20"
                                                    >
                                                        <a href={payment.manual_payment_details?.presigned_url || "#"} target="_blank" rel="noopener noreferrer">
                                                            <Eye className="mr-2 h-4 w-4" /> {t("view_internal_doc")}
                                                        </a>
                                                    </Button>

                                                    {payment.manual_payment_details?.reference_url && (
                                                        <Button
                                                            asChild
                                                            variant="outline"
                                                            size="default"
                                                            className="w-full text-xs h-10 border-slate-200 font-bold hover:bg-slate-50 shrink-0 text-slate-700"
                                                        >
                                                            <a href={payment.manual_payment_details.reference_url} target="_blank" rel="noopener noreferrer">
                                                                <Eye className="mr-2 h-4 w-4" /> {t("external_receipt")}
                                                            </a>
                                                        </Button>
                                                    )}

                                                    {!payment.manual_payment_details?.presigned_url && !payment.manual_payment_details?.reference_url && (
                                                        <div className="p-3 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                                            <p className="text-[11px] text-slate-400 font-medium italic text-center">
                                                                {t("no_active_docs")}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {payment.manual_payment_details && (
                                                <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-slate-50/50">
                                                    <h3 className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400">{t("manual_details")}</h3>
                                                    <div className="space-y-3">
                                                        <div className="flex justify-between items-start gap-4 text-xs">
                                                            <span className="text-slate-500 font-bold uppercase tracking-wider shrink-0">{t("ref_id")}</span>
                                                            <span className="font-mono font-bold text-slate-900 text-right break-all">{payment.manual_payment_details.reference_id || "--"}</span>
                                                        </div>
                                                        <div className="flex justify-between items-start gap-4 text-xs">
                                                            <span className="text-slate-500 font-bold uppercase tracking-wider shrink-0">{t("date")}</span>
                                                            <span className="font-black text-slate-900 text-right">{payment.manual_payment_details.date || "--"}</span>
                                                        </div>
                                                        <div className="pt-2">
                                                            <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">{t("notes")}</span>
                                                            <div className="mt-1.5 p-3 bg-white border border-slate-100 rounded-lg text-xs text-slate-600 leading-relaxed font-medium italic shadow-sm">
                                                                {payment.manual_payment_details.note || t("no_notes")}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row gap-2 min-h-[70px] shrink-0">
                                            {payment.confirmation_method === "manual" && !payment.paid && (
                                                <Button
                                                    onClick={handleConfirm}
                                                    disabled={isConfirming}
                                                    className="w-full sm:flex-1 h-10 bg-brand-primary hover:bg-brand-primary/95 text-white font-black shadow-lg shadow-brand-primary/10 active:scale-95 transition-all text-xs order-1 sm:order-2"
                                                >
                                                    {isConfirming ? (
                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    ) : null}
                                                    {isConfirming ? t("confirming") : t("confirm_payment")}
                                                </Button>
                                            )}
                                            <Button
                                                variant="outline"
                                                onClick={() => setSelectedPaymentId(null)}
                                                disabled={isConfirming}
                                                className="w-full sm:flex-1 h-10 font-black text-slate-600 border-slate-200 bg-white hover:bg-slate-50 active:scale-95 transition-transform text-xs order-2 sm:order-1"
                                            >
                                                {t("close")}
                                            </Button>
                                        </div>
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

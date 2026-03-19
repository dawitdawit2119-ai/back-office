"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Mail, Truck, Box, Scale, Calendar, AlertTriangle, MapPin } from "lucide-react";
import { TransporterQuote } from '../../server/types';

interface TransporterQuoteCardProps {
    data: TransporterQuote;
}

export function TransporterQuoteCard({ data }: TransporterQuoteCardProps) {
    const { t } = useTranslation();
    if (!data) return null;
    const { organization, price_quotes } = data;

    const currentDate = new Date();

    const activeQuotes = price_quotes?.filter(quote => {
        const isValidDate = new Date(quote.valid_to) >= currentDate;
        const isActive = (quote.status || "").toUpperCase() === 'ACTIVE';

        if (!isActive || !isValidDate) {
            console.log(`[DEBUG] Quote ${quote.id} filtered out: Active=${isActive}, ValidDate=${isValidDate}`);
        }

        return isActive && isValidDate;
    });

    // If no active quotes, we still want to show the card if there's organization data
    const hasActiveQuotes = activeQuotes && activeQuotes.length > 0;
    const fallbackAmount = organization.amount ? Number(organization.amount) : 0;

    return (
        <Card className="w-full mb-4 shadow-sm border-zinc-200 dark:border-zinc-800 bg-card overflow-hidden">
            <CardHeader className="pb-3 bg-zinc-50/50 dark:bg-zinc-900/50 pt-4 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-brand-primary/10 dark:bg-brand-primary/20 flex items-center justify-center text-brand-primary font-bold text-base shrink-0">
                                {organization.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <CardTitle className="text-base font-bold text-zinc-900 dark:text-zinc-50 leading-tight">
                                    {organization.name}
                                </CardTitle>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-[10px] text-zinc-400 font-mono uppercase">ID: {organization.id}</span>
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-normal text-zinc-500 border-zinc-200 dark:border-zinc-800">
                                        {organization.type}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5 mt-2 pl-[52px]">
                        {organization.email && (
                            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                <Mail className="h-3 w-3" />
                                <span className="truncate">{organization.email}</span>
                            </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                            <Badge variant="secondary" className="bg-brand-primary/10 text-brand-primary border-brand-primary/20 flex items-center gap-1 py-0.5 px-2">
                                <Truck className="h-3 w-3" />
                                <span className="font-bold">{organization.available_trucks ?? 0}</span>
                                <span className="text-[10px] scale-90 opacity-80 uppercase tracking-tighter">{t('trucks')}</span>
                            </Badge>
                            {organization.nearest_distance != null && (
                                <Badge variant="outline" className="text-zinc-500 border-zinc-200 dark:border-zinc-800 flex items-center gap-1 py-0.5 px-2">
                                    <MapPin className="h-3 w-3" />
                                    <span className="font-bold">{organization.nearest_distance.toFixed(1)}</span>
                                    <span className="text-[10px] scale-90 opacity-80 uppercase tracking-tighter">{t('km')}</span>
                                </Badge>
                            )}
                        </div>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {hasActiveQuotes ? activeQuotes.map((quote) => (
                        <div key={quote.id} className="p-4 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors group">
                            {/* ... existing quote display ... */}
                            <div className="flex flex-col gap-3">
                                {/* Top Row: Price & Status */}
                                <div className="flex items-start justify-between">
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                                            {quote.amount.toLocaleString()}
                                        </span>
                                        <span className="text-xs font-medium text-zinc-500">{quote.currency}</span>
                                    </div>
                                    <Badge variant={(quote.status || "").toUpperCase() === "ACTIVE" ? "default" : "secondary"} className="text-[10px] px-2 h-5">
                                        {quote.status}
                                    </Badge>
                                </div>

                                {/* Middle Row: Truck & Container */}
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 rounded bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary shrink-0">
                                            <Truck className="h-3.5 w-3.5" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-xs uppercase text-zinc-800 dark:text-zinc-300 font-bold tracking-wider">{t('truck')}</span>
                                            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 capitalize truncate">
                                                {quote.truck_type?.replace(/_/g, ' ') || 'N/A'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 rounded bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary shrink-0">
                                            <Box className="h-3.5 w-3.5" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-xs uppercase text-zinc-800 dark:text-zinc-300 font-bold tracking-wider">{t('container')}</span>
                                            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 capitalize truncate">
                                                {quote.container_size?.replace(/_/g, ' ') || 'N/A'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Bottom Row: Weight & Validity */}
                                <div className="flex items-center justify-between pt-1 border-t border-zinc-50 dark:border-zinc-900 mt-1">
                                    <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                                        <Scale className="h-3 w-3 text-zinc-400" />
                                        <span className="text-zinc-400">{t('range')}:</span>
                                        <span>{quote.gross_weight_min}-{quote.gross_weight_max}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                                        <Calendar className="h-3 w-3 text-zinc-400" />
                                        <span>{t('until')} {new Date(quote.valid_to).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )) : (
                        <div className="p-5 text-center bg-zinc-50/30 dark:bg-zinc-900/30">
                            {fallbackAmount > 0 ? (
                                <div className="flex flex-col items-center gap-2">
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                                            {fallbackAmount.toLocaleString()}
                                        </span>
                                        <span className="text-xs font-medium text-zinc-500">ETB</span>
                                    </div>
                                    <p className="text-xs text-zinc-500 font-medium">{t('standard_rate_no_quotes')}</p>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2">
                                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                                    <p className="text-sm text-zinc-500 font-medium">No active quotes available</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

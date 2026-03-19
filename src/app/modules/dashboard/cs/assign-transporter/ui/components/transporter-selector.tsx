"use client";

import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ChevronDown, Truck, MapPin, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface Transporter {
  id?: number;
  name: string;
  email?: string;
  phone?: string;
  containersCovered?: number;
  basePrice?: number; // Optional as not coming from suggestions anymore
  minWeight?: number; // Optional
  maxWeight?: number; // Optional
  availableTrucks?: number;
  nearestDistance?: number | null;
}

interface TransporterSelectorProps {
  transporters: Transporter[];
  selectedTransporter: Transporter | null;
  onSelect: (transporter: Transporter | null) => void;
  disabled?: boolean;
}

export function TransporterSelector({
  transporters,
  selectedTransporter,
  onSelect,
  disabled = false,
}: TransporterSelectorProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between"
          disabled={disabled}
        >
          <span>
            {selectedTransporter
              ? selectedTransporter.name
              : t("select_transporter")}
          </span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] p-0" align="start">
        <div className="max-h-[250px] overflow-y-auto scrollbar-hide">
          {transporters.length === 0 ? (
            <p className="text-xs text-zinc-500 p-3 italic">
              {t('no_transporters_found')}
            </p>
          ) : (
            <>
              {transporters.map((transporter) => (
                <div
                  key={transporter.name}
                  className="flex items-center gap-3 p-3 hover:bg-brand-primary/5 dark:hover:bg-brand-primary/10 cursor-pointer border-b border-zinc-100 dark:border-zinc-800 last:border-0"
                  onClick={() => {
                    onSelect(transporter);
                    setOpen(false);
                  }}
                >
                  <div className="flex-1">
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                      {transporter.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/10 border-transparent text-[10px] h-5 px-1.5 font-bold">
                        <Truck className="h-2.5 w-2.5 mr-1" />
                        {transporter.availableTrucks ?? 0} {t('trucks')}
                      </Badge>
                      {transporter.nearestDistance != null && (
                        <Badge variant="outline" className="text-zinc-500 border-zinc-200 dark:border-zinc-800 text-[10px] h-5 px-1.5 font-bold">
                          <MapPin className="h-2.5 w-2.5 mr-1" />
                          {transporter.nearestDistance.toFixed(1)} {t('km')}
                        </Badge>
                      )}
                      {transporter.basePrice !== undefined && transporter.basePrice > 0 && (
                        <span className="text-[10px] font-bold text-zinc-400 ml-1">
                          • ETB {transporter.basePrice.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
        {selectedTransporter && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-wrap gap-2 items-center">
            <Badge variant="secondary" className="bg-brand-primary text-white hover:bg-brand-primary border-transparent text-[10px] h-5 px-2 font-black uppercase">
              <Truck className="h-3 w-3 mr-1" />
              {selectedTransporter.availableTrucks ?? 0} {t('trucks_available')}
            </Badge>
            {selectedTransporter.nearestDistance != null && (
              <Badge variant="outline" className="bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700 text-[10px] h-5 px-2 font-bold uppercase">
                <MapPin className="h-3 w-3 mr-1" />
                {selectedTransporter.nearestDistance.toFixed(1)} {t('km')}
              </Badge>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

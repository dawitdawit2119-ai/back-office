"use client";

import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ChevronDown, Truck } from "lucide-react";

export interface Transporter {
  name: string;
  basePrice: number;
  minWeight: number;
  maxWeight: number;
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
              : "Select transporter"}
          </span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <div className="max-h-[200px] overflow-y-auto scrollbar-hide">
          {transporters.length === 0 ? (
            <div className="p-4 text-sm text-zinc-500 text-center">
              No transporters available
            </div>
          ) : (
            transporters.map((transporter) => (
              <div
                key={transporter.name}
                className="flex items-center gap-3 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer border-b border-zinc-100 dark:border-zinc-800 last:border-0"
                onClick={() => {
                  onSelect(transporter);
                  setOpen(false);
                }}
              >
                <Truck className="h-4 w-4 text-zinc-400" />
                <div className="flex-1">
                  <div className="text-sm font-medium">
                    {transporter.name}
                  </div>
                  <div className="text-xs text-zinc-500">
                    ${transporter.basePrice.toLocaleString()} •{" "}
                    {transporter.minWeight}–{transporter.maxWeight}t
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        {selectedTransporter && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 text-xs text-zinc-600 dark:text-zinc-400">
            ${selectedTransporter.basePrice.toLocaleString()} •{" "}
            {selectedTransporter.minWeight}–{selectedTransporter.maxWeight}t
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}


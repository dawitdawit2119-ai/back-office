"use client";

import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export interface ReturnLocationInfo {
  country: string;
  city: string;
  port: string;
  address: string;
}

export interface Container {
  id: string;
  /** Display name from API (container_number); used for Price Requested column and labels */
  containerName?: string;
  numericId?: number; // Added for API submission
  type: string;
  weight: number;
  /** Unit from API (e.g. kg, tons) - gross_weight_unit */
  weightUnit?: string;
  contents: string;
  status: "price-requested" | "assigned";
  isReturning?: boolean; // Whether this container is returning
  returnLocationInfo?: ReturnLocationInfo | null; // Return location information
}

interface ContainerSelectorProps {
  containers: Container[];
  selectedContainers: string[];
  onSelectionChange: (selected: string[]) => void;
  maxSelection?: number;
  disabled?: boolean;
}

export function ContainerSelector({
  containers,
  selectedContainers,
  onSelectionChange,
  maxSelection = 2,
  disabled = false,
}: ContainerSelectorProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const availableContainers = containers.filter(
    (c) => c.status === "price-requested",
  );

  const toggleContainer = (containerId: string) => {
    if (disabled) return;

    if (selectedContainers.includes(containerId)) {
      onSelectionChange(selectedContainers.filter((id) => id !== containerId));
    } else {
      if (selectedContainers.length >= maxSelection) {
        return;
      }
      onSelectionChange([...selectedContainers, containerId]);
    }
  };

  const selectedContainersData = availableContainers.filter((c) =>
    selectedContainers.includes(c.id),
  );

  const totalWeight = selectedContainersData.reduce(
    (sum, c) => sum + c.weight,
    0,
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between"
          disabled={disabled}
        >
          <div className="flex flex-col items-start">
            <span className="text-[9px] uppercase tracking-widest font-bold text-zinc-500">
              {t('containers')}
            </span>
            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate max-w-[150px]">
              {selectedContainers.length === 0
                ? t('select')
                : `${selectedContainers.length} ${t('selected')}`}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <div className="max-h-[200px] overflow-y-auto scrollbar-hide">
          {availableContainers.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                {t('available_containers')}
              </p>
            </div>
          ) : (
            availableContainers.map((container) => (
              <div
                key={container.id}
                className={cn(
                  "flex items-center gap-3 p-3 hover:bg-brand-primary/5 dark:hover:bg-brand-primary/10 cursor-pointer",
                  selectedContainers.includes(container.id) &&
                    "bg-brand-primary/10 dark:bg-brand-primary/20",
                )}
                onClick={() => toggleContainer(container.id)}
              >
                <Checkbox
                  checked={selectedContainers.includes(container.id)}
                  onCheckedChange={() => toggleContainer(container.id)}
                />
                <div className="flex-1">
                  <div className="text-sm font-medium">
                    {container.containerName ?? container.id} - {container.type}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {container.weight}
                    {container.weightUnit ? ` ${container.weightUnit}` : ""}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        {selectedContainers.length > 0 && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 text-xs text-zinc-600 dark:text-zinc-400">
            Selected:{" "}
            {selectedContainersData
              .map((c) => c.containerName ?? c.id)
              .join(", ")}{" "}
            ({totalWeight} total)
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

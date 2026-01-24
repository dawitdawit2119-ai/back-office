"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ContainerSelector, Container } from "./container-selector";
import {
  TransporterSelector,
  Transporter,
} from "./transporter-selector";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

interface AssignmentBarProps {
  containers: Container[];
  transporters: Transporter[];
  onConfirm: (assignment: {
    containers: string[];
    transporter: Transporter;
    price: number;
  }) => void;
  disabled?: boolean;
}

export function AssignmentBar({
  containers,
  transporters,
  onConfirm,
  disabled = false,
}: AssignmentBarProps) {
  const [selectedContainers, setSelectedContainers] = useState<string[]>([]);
  const [selectedTransporter, setSelectedTransporter] =
    useState<Transporter | null>(null);
  const [price, setPrice] = useState<string>("");
  const [autoPriceInfo, setAutoPriceInfo] = useState<string>("");
  const [includeReturningFee, setIncludeReturningFee] = useState<boolean>(false);
  const [errorDialog, setErrorDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({
    open: false,
    title: "",
    message: "",
  });

  // Check if any selected container is returning (either isReturning is true OR has returnLocationInfo)
  const hasReturningContainer = selectedContainers.length > 0 && selectedContainers.some((containerId) => {
    const container = containers.find((c) => c.id === containerId);
    if (!container) return false;
    
    // Check if container is returning (isReturning is true)
    const isReturning = container.isReturning === true;
    
    // Check if container has return location info (not null/undefined and is an object with data)
    const hasReturnLocation = container.returnLocationInfo !== null && 
                              container.returnLocationInfo !== undefined &&
                              typeof container.returnLocationInfo === 'object' &&
                              Object.keys(container.returnLocationInfo).length > 0;
    
    // Debug log (remove in production)
    if (process.env.NODE_ENV === 'development' && selectedContainers.length > 0) {
      console.log('Container check:', {
        containerId,
        isReturning,
        hasReturnLocation,
        returnLocationInfo: container.returnLocationInfo,
        result: isReturning || hasReturnLocation
      });
    }
    
    return isReturning || hasReturnLocation;
  });

  // Reset returning fee checkbox when selection changes
  useEffect(() => {
    if (!hasReturningContainer) {
      setIncludeReturningFee(false);
    }
  }, [hasReturningContainer]);

  // Calculate auto price when selection changes
  useEffect(() => {
    if (!selectedTransporter || selectedContainers.length === 0) {
      setAutoPriceInfo("");
      setPrice("");
      return;
    }

    const selectedContainersData = containers.filter((c) =>
      selectedContainers.includes(c.id)
    );
    const totalWeight = selectedContainersData.reduce(
      (sum, c) => sum + c.weight,
      0
    );

    // Skip calculation if basePrice is missing
    if (selectedTransporter.basePrice === undefined) {
      setAutoPriceInfo("");
      // Don't clear manual price if user entered one, or maybe alert them to enter manually
      return;
    }

    let calculatedPrice =
      selectedTransporter.basePrice * selectedContainers.length;

    // Premium for heavy loads
    if (totalWeight > 40) {
      calculatedPrice *= 1.2;
    }

    // Add returning fee if checkbox is checked
    if (includeReturningFee && hasReturningContainer) {
      calculatedPrice += 10000;
    }

    setPrice(calculatedPrice.toString());
    setAutoPriceInfo(
      `Auto-calculated: ETB ${calculatedPrice.toLocaleString()}`
    );
  }, [selectedContainers, selectedTransporter, containers, includeReturningFee, hasReturningContainer]);

  const showError = (title: string, message: string) => {
    setErrorDialog({
      open: true,
      title,
      message,
    });
  };

  const handleConfirm = () => {
    if (selectedContainers.length === 0) {
      showError("Missing Selection", "Please select at least one container.");
      return;
    }

    if (!selectedTransporter) {
      showError("Missing Selection", "Please select a transporter.");
      return;
    }

    if (!price || parseFloat(price) <= 0) {
      showError("Invalid Price", "Please enter a valid price.");
      return;
    }

    const selectedContainersData = containers.filter((c) =>
      selectedContainers.includes(c.id)
    );
    const totalWeight = selectedContainersData.reduce(
      (sum, c) => sum + c.weight,
      0
    );

    // Only validate weight if transporter has limits defined
    if (selectedTransporter.minWeight !== undefined && selectedTransporter.maxWeight !== undefined) {
      if (
        totalWeight < selectedTransporter.minWeight ||
        totalWeight > selectedTransporter.maxWeight
      ) {
        showError(
          "Weight Out of Range",
          `Total weight (${totalWeight}) is outside transporter range (${selectedTransporter.minWeight}–${selectedTransporter.maxWeight}).`
        );
        return;
      }
    }

    // The price already includes the returning fee if checkbox was checked
    // (handled by useEffect for auto-calculation or checkbox handler for manual entry)
    const finalPrice = parseFloat(price);

    onConfirm({
      containers: selectedContainers,
      transporter: selectedTransporter,
      price: finalPrice,
    });

    // Reset form
    setSelectedContainers([]);
    setSelectedTransporter(null);
    setPrice("");
    setAutoPriceInfo("");
    setIncludeReturningFee(false);
  };

  const canConfirm =
    selectedContainers.length > 0 &&
    selectedTransporter !== null &&
    price &&
    parseFloat(price) > 0;

  return (
    <div className="bg-zinc-50 dark:bg-zinc-900 rounded-lg p-4 md:p-5 flex flex-col sm:flex-row flex-wrap gap-4 items-stretch sm:items-end border border-zinc-200 dark:border-zinc-800">
      <div className="flex-1 min-w-[180px]">
        <Label className="text-sm font-semibold mb-1 block">
          Containers
        </Label>
        <ContainerSelector
          containers={containers}
          selectedContainers={selectedContainers}
          onSelectionChange={setSelectedContainers}
          maxSelection={2}
          disabled={disabled}
        />
      </div>

      <div className="flex-1 min-w-[180px]">
        <Label className="text-sm font-semibold mb-1 block">
          Transporter
        </Label>
        <TransporterSelector
          transporters={transporters}
          selectedTransporter={selectedTransporter}
          onSelect={setSelectedTransporter}
          disabled={disabled}
        />
      </div>

      <div className="w-full sm:w-[140px]">
        <Label htmlFor="price-input" className="text-sm font-semibold mb-1 block">
          Price (ETB)
        </Label>
        <Input
          id="price-input"
          type="number"
          min="0"
          placeholder="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          disabled={disabled}
          className="h-9"
        />
        {autoPriceInfo && (
          <p className="text-[10px] text-zinc-500 mt-1">{autoPriceInfo}</p>
        )}
        {hasReturningContainer && (
          <div className="mt-2 flex items-center gap-2">
            <Checkbox
              id="returning-fee"
              checked={includeReturningFee}
              onCheckedChange={(checked) => {
                setIncludeReturningFee(checked === true);
                // The useEffect will handle recalculating the price
                // For manual price entry, we add/subtract 10000
                if (price && !selectedTransporter?.basePrice) {
                  // Only adjust if no auto-calculation (manual entry)
                  const currentPrice = parseFloat(price);
                  if (checked) {
                    setPrice((currentPrice + 10000).toString());
                  } else {
                    setPrice(Math.max(0, currentPrice - 10000).toString());
                  }
                }
              }}
              disabled={disabled}
            />
            <Label
              htmlFor="returning-fee"
              className="text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer"
            >
              Add ETB 10,000 (returning container)
            </Label>
          </div>
        )}
      </div>

      <div className="flex items-end mt-2 sm:mt-0">
        <Button
          onClick={handleConfirm}
          disabled={!canConfirm || disabled}
          className="w-full sm:w-auto bg-brand-primary hover:bg-brand-primary/90 text-white font-semibold px-6 h-9"
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Confirm Assignment
        </Button>
      </div>

      {/* Error Dialog */}
      <Dialog
        open={errorDialog.open}
        onOpenChange={(open) =>
          setErrorDialog({ ...errorDialog, open })
        }
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-yellow-100 dark:bg-yellow-900/20">
                <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <DialogTitle className="text-lg font-semibold">
                {errorDialog.title}
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm text-zinc-600 dark:text-zinc-400 pt-2">
              {errorDialog.message}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => setErrorDialog({ ...errorDialog, open: false })}
              className="w-full sm:w-auto"
            >
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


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
  const [errorDialog, setErrorDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({
    open: false,
    title: "",
    message: "",
  });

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

    setPrice(calculatedPrice.toString());
    setAutoPriceInfo(
      `Auto-calculated: $${calculatedPrice.toLocaleString()}`
    );
  }, [selectedContainers, selectedTransporter, containers]);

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
          `Total weight (${totalWeight}t) is outside transporter range (${selectedTransporter.minWeight}–${selectedTransporter.maxWeight}t).`
        );
        return;
      }
    }

    onConfirm({
      containers: selectedContainers,
      transporter: selectedTransporter,
      price: parseFloat(price),
    });

    // Reset form
    setSelectedContainers([]);
    setSelectedTransporter(null);
    setPrice("");
    setAutoPriceInfo("");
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
          Price ($)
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


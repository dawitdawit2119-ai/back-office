"use client";

import { useState } from "react";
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
import { TransporterSelector, Transporter } from "./transporter-selector";
import { Trash2, ChevronRight, Package, Calculator, Truck, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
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

export function AssignmentBar({ containers, transporters, onConfirm, disabled }: AssignmentBarProps) {
  const { t } = useTranslation();
  const [selectedContainers, setSelectedContainers] = useState<string[]>([]);
  const [selectedTransporter, setSelectedTransporter] =
    useState<Transporter | null>(null);
  const [price, setPrice] = useState<string>("");
  const [errorDialog, setErrorDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({
    open: false,
    title: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false); // Added for the new button state

  // Check if any selected container is returning (either isReturning is true OR has returnLocationInfo)
  const hasReturningContainer =
    selectedContainers.length > 0 &&
    selectedContainers.some((containerId) => {
      const container = containers.find((c) => c.id === containerId);
      if (!container) return false;

      // Check if container is returning (isReturning is true)
      const isReturning = container.isReturning === true;

      // Check if container has return location info (not null/undefined and is an object with data)
      const hasReturnLocation =
        container.returnLocationInfo !== null &&
        container.returnLocationInfo !== undefined &&
        typeof container.returnLocationInfo === "object" &&
        Object.keys(container.returnLocationInfo).length > 0;

      // Debug log (remove in production)
      if (
        process.env.NODE_ENV === "development" &&
        selectedContainers.length > 0
      ) {
        console.log("Container check:", {
          containerId,
          isReturning,
          hasReturnLocation,
          returnLocationInfo: container.returnLocationInfo,
          result: isReturning || hasReturnLocation,
        });
      }

      return isReturning || hasReturnLocation;
    });

  const showError = (title: string, message: string) => {
    setErrorDialog({
      open: true,
      title,
      message,
    });
  };

  const handleConfirm = async () => { // Made async for potential future use with isSubmitting
    if (selectedContainers.length === 0) {
      showError(t("missing_selection_title"), t("select_at_least_one_container"));
      return;
    }

    if (!selectedTransporter) {
      showError(t("missing_selection_title"), t("select_a_transporter"));
      return;
    }

    if (!price || parseFloat(price) <= 0) {
      showError(t("invalid_price_title"), t("enter_valid_price"));
      return;
    }

    setIsSubmitting(true); // Set submitting state
    try {
      // An additional container return fee (ETB 10,000) applies when returning containers are selected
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
    } finally {
      setIsSubmitting(false); // Reset submitting state
    }
  };

  const canConfirm =
    selectedContainers.length > 0 &&
    selectedTransporter !== null &&
    price &&
    parseFloat(price) > 0;

  return (
    <div className="bg-zinc-50 dark:bg-zinc-900 rounded-lg p-4 md:p-5 flex flex-col sm:flex-row flex-wrap gap-4 items-stretch sm:items-start border border-zinc-200 dark:border-zinc-800">
      <div className="flex-1 min-w-[180px]">
        <Label className="text-sm font-semibold mb-1 block">{t('containers_label')}</Label>
        <ContainerSelector
          containers={containers}
          selectedContainers={selectedContainers}
          onSelectionChange={setSelectedContainers}
          maxSelection={2}
          disabled={disabled}
        />
      </div>

      <div className="flex-1 min-w-[180px]">
        <Label className="text-sm font-semibold mb-1 block">{t('transporter_label')}</Label>
        <TransporterSelector
          transporters={transporters}
          selectedTransporter={selectedTransporter}
          onSelect={setSelectedTransporter}
          disabled={disabled}
        />
      </div>

      <div className="w-full sm:flex-1 sm:min-w-[140px] flex flex-col">
        <Label
          htmlFor="price-input"
          className="text-sm font-semibold mb-1 block"
        >
          {t('price_etb_label')}
        </Label>
        <Input
          id="price-input"
          type="number"
          min="0"
          placeholder="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          onFocus={() => {
            if (price === "0") setPrice("");
          }}
          disabled={disabled}
          className="h-9 w-full sm:w-[140px]"
        />
        {hasReturningContainer && (
          <div className="mt-2 w-full flex items-center gap-1.5 text-[10px] font-bold text-brand-primary uppercase tracking-tight">
            <CheckCircle2 className="h-3 w-3 shrink-0" />
            <span>{t('additional_return_fee_message')}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col h-full justify-start items-stretch sm:items-start">
        <div className="hidden sm:block h-[20px] mb-1"></div>{" "}
        {/* Spacer to align with labels */}
        <Button
          onClick={handleConfirm}
          disabled={selectedContainers.length === 0 || !selectedTransporter || !price || isSubmitting || disabled}
          className="h-12 px-8 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white shadow-lg shadow-brand-primary/20 transition-all font-bold text-sm flex items-center gap-2 group shrink-0"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t('confirm_assignment')}
          <div className="flex items-center justify-center w-5 h-5 rounded-full bg-white/20 group-hover:translate-x-0.5 transition-transform">
            <ChevronRight className="h-3 w-3" />
          </div>
        </Button>
      </div>

      {/* Error Dialog */}
      <Dialog
        open={errorDialog.open}
        onOpenChange={(open) => setErrorDialog({ ...errorDialog, open })}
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

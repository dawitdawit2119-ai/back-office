"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Container } from "./container-selector";
import { Transporter } from "./transporter-selector";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Assignment {
  date: Date;
  containers: Container[];
  transporter: string;
  price: number;
}

interface EditAssignmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignment: Assignment | null;
  transporters: Transporter[];
  /** Containers that can be selected (e.g. assignment's + available from ship) */
  availableContainersForEdit: Container[];
  onSave: (data: {
    transporter: string;
    price: number;
    containerIds: number[];
  }) => void;
}

export function EditAssignmentModal({
  open,
  onOpenChange,
  assignment,
  transporters,
  availableContainersForEdit,
  onSave,
}: EditAssignmentModalProps) {
  const { t } = useTranslation();
  const [transporter, setTransporter] = useState(assignment?.transporter || "");
  const [price, setPrice] = useState(assignment?.price.toString() || "");
  const [selectedContainerIds, setSelectedContainerIds] = useState<string[]>(
    assignment?.containers.map((c) => c.id) ?? [],
  );
  const [containersOpen, setContainersOpen] = useState(false);

  useEffect(() => {
    if (assignment) {
      setTransporter(assignment.transporter);
      setPrice(assignment.price.toString());
      setSelectedContainerIds(assignment.containers.map((c) => c.id));
    }
  }, [assignment]);

  const toggleContainer = (containerId: string) => {
    setSelectedContainerIds((prev) =>
      prev.includes(containerId)
        ? prev.filter((id) => id !== containerId)
        : [...prev, containerId],
    );
  };

  const selectedContainersData = availableContainersForEdit.filter((c) =>
    selectedContainerIds.includes(c.id),
  );

  const handleSave = () => {
    if (!price || parseFloat(price) <= 0) {
      alert(t("enter_valid_price"));
      return;
    }

    if (!transporter) {
      alert(t("select_a_transporter"));
      return;
    }

    const containerIds = selectedContainersData
      .map((c) => c.numericId)
      .filter((id): id is number => id != null);

    if (containerIds.length === 0) {
      alert(t("select_at_least_one_container"));
      return;
    }

    onSave({
      transporter,
      price: parseFloat(price),
      containerIds,
    });

    onOpenChange(false);
  };

  if (!assignment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{t('edit_assignment')}</DialogTitle>
          <DialogDescription>
            {t('update_assignment_description')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label>{t('containers_label')}</Label>
            <Popover open={containersOpen} onOpenChange={setContainersOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-between mt-2",
                    !selectedContainerIds.length && "text-zinc-500",
                  )}
                >
                  <span>
                    {selectedContainerIds.length > 0
                      ? `${selectedContainerIds.length} ${t('containers')} ${t('selected')}`
                      : t('select_containers')}
                  </span>
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-[var(--radix-popover-trigger-width)] p-0"
                align="start"
              >
                <div className="max-h-[220px] overflow-y-auto">
                  {availableContainersForEdit.length === 0 ? (
                    <div className="p-4 text-sm text-zinc-500 text-center">
                      {t('no_containers_remaining')}
                    </div>
                  ) : (
                    availableContainersForEdit.map((container) => (
                      <div
                        key={container.id}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer",
                          selectedContainerIds.includes(container.id) &&
                            "bg-brand-primary/10 dark:bg-brand-primary/20",
                        )}
                        onClick={() => toggleContainer(container.id)}
                      >
                        <Checkbox
                          checked={selectedContainerIds.includes(container.id)}
                          onCheckedChange={() => toggleContainer(container.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium">
                            {container.containerName ?? container.id} –{" "}
                            {container.type}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {container.weight}
                            {container.weightUnit
                              ? ` ${container.weightUnit}`
                              : ""}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                {selectedContainersData.length > 0 && (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {t('selected')}:{" "}
                    {selectedContainersData
                      .map((c) => c.containerName ?? c.id)
                      .join(", ")}
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label htmlFor="edit-transporter">{t('transporter_label')}</Label>
            <Select value={transporter} onValueChange={setTransporter}>
              <SelectTrigger id="edit-transporter" className="w-full mt-2">
                <SelectValue placeholder={t('select_a_transporter')} />
              </SelectTrigger>
              <SelectContent>
                {transporters.map((t) => (
                  <SelectItem key={t.name} value={t.name}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="edit-price">{t('price_etb_label')}</Label>
            <Input
              id="edit-price"
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-2"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button
            onClick={handleSave}
            className="bg-brand-primary hover:bg-brand-primary/90"
          >
            {t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

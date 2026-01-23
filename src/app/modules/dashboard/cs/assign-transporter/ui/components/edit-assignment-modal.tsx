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
import { Container } from "./container-selector";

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
  onSave: (assignment: { transporter: string; price: number }) => void;
}

export function EditAssignmentModal({
  open,
  onOpenChange,
  assignment,
  onSave,
}: EditAssignmentModalProps) {
  const [transporter, setTransporter] = useState(assignment?.transporter || "");
  const [price, setPrice] = useState(assignment?.price.toString() || "");

  useEffect(() => {
    if (assignment) {
      setTransporter(assignment.transporter);
      setPrice(assignment.price.toString());
    }
  }, [assignment]);

  const handleSave = () => {
    if (!price || parseFloat(price) <= 0) {
      alert("Enter valid price.");
      return;
    }

    onSave({
      transporter,
      price: parseFloat(price),
    });

    onOpenChange(false);
  };

  if (!assignment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Assignment</DialogTitle>
          <DialogDescription>
            Update transporter and price for this assignment
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label>Containers</Label>
            <div className="mt-2 p-3 bg-zinc-50 dark:bg-zinc-900 rounded-md">
              {assignment.containers
                .map((c) => `${c.id} (${c.weight}t)`)
                .join(", ")}
            </div>
          </div>

          <div>
            <Label htmlFor="edit-transporter">Transporter</Label>
            <Input
              id="edit-transporter"
              value={transporter}
              onChange={(e) => setTransporter(e.target.value)}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="edit-price">Price ($)</Label>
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
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-brand-primary hover:bg-brand-primary/90">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useCreateOrganization } from "../../hooks/use-create-organization";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function OrganizationFormModal({ open, onClose }: Props) {
  const [type, setType] = useState<"shipper" | "transporter">("shipper");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const { mutate, isPending } = useCreateOrganization();

  const handleSubmit = () => {
    mutate(
      {
        type,
        name,
        email: email || undefined,
        phone: phone || undefined,
      },
      {
        onSuccess: () => {
          onClose();
          setName("");
          setEmail("");
          setPhone("");
          setType("shipper");
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Organization</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Select
            value={type}
            onValueChange={(v) => setType(v as "shipper" | "transporter")}
          >
            <SelectTrigger>
              <SelectValue placeholder="Organization type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="shipper">Shipper</SelectItem>
              <SelectItem value="transporter">Transporter</SelectItem>
            </SelectContent>
          </Select>

          <Input
            placeholder="Organization name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Input
            placeholder="Email (optional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            placeholder="Phone (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={!name || isPending}
          >
            {isPending ? "Creating..." : "Create Organization"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

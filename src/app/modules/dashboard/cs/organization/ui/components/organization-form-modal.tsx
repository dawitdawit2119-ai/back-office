"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  const [type, setType] = useState<"shipper" | "transporter" | "clearing_agent">(
    "shipper",
  );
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
          <DialogTitle>{t('create_org')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Select
            value={type}
            onValueChange={(v) => setType(v as "shipper" | "transporter" | "clearing_agent")}
          >
            <SelectTrigger>
              <SelectValue placeholder={t('org_type_placeholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="shipper">{t('roles.shipper')}</SelectItem>
              <SelectItem value="transporter">{t('roles.transporter')}</SelectItem>
              <SelectItem value="clearing_agent">{t("org_type_clearing_agent")}</SelectItem>
            </SelectContent>
          </Select>

          <Input
            placeholder={t('org_name_placeholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Input
            placeholder={t('email_optional')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            placeholder={t('phone_optional')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={!name || isPending}
          >
            {isPending ? t('creating') : t('create_org')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

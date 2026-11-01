"use client";

import { useState } from "react";
import { Loader2, MonitorSmartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/auth-context";

/**
 * "Sign out of all devices": revokes every refresh token of the user
 * (POST /auth/logout?all=true) after a confirmation.
 */
export function SignOutAllDevicesButton({
  className,
  variant = "outline",
}: {
  className?: string;
  variant?: "outline" | "ghost" | "destructive";
}) {
  const { t } = useTranslation("auth");
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    setPending(true);
    try {
      await logout({ allDevices: true });
    } finally {
      setPending(false);
      setOpen(false);
    }
  };

  return (
    <>
      <Button type="button" variant={variant} className={className} onClick={() => setOpen(true)}>
        <MonitorSmartphone className="mr-2 h-4 w-4" />
        {t("logout_all_devices")}
      </Button>
      <Dialog open={open} onOpenChange={(v) => !pending && setOpen(v)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{t("logout_all_devices_title")}</DialogTitle>
            <DialogDescription>{t("logout_all_devices_description")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-3 sm:gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              className="flex-1 bg-destructive hover:bg-destructive/90 text-white"
              disabled={pending}
              onClick={confirm}
            >
              {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("logout_all_devices_confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

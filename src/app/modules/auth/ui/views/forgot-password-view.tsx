"use client";

import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { ForgotPasswordForm } from "../components/forgot-password-form";

export function ForgotPasswordView() {
  const { t } = useTranslation("auth");
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-primary">
              {t("portal_title")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("forgot_description")}
            </p>
          </div>

          <ForgotPasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}

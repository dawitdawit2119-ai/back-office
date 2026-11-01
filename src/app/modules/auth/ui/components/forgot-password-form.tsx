"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Mail, Loader2, CheckCircle, AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useRequestPasswordReset } from "../../server/hooks/use-request-password-reset";
import { passwordResetErrorMessage } from "./password-reset-errors";

const makeSchema = (t: (key: string) => string) =>
  z.object({ email: z.string().trim().email(t("error_email_invalid")) });

type FormData = z.infer<ReturnType<typeof makeSchema>>;

export function ForgotPasswordForm() {
  const { t } = useTranslation("auth");
  const mutation = useRequestPasswordReset();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const schema = useMemo(() => makeSchema(t), [t]);
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: FormData) => {
    setError(null);
    try {
      await mutation.mutateAsync(data.email);
    } catch (err) {
      setError(passwordResetErrorMessage(err, t));
    }
  };

  // The backend answers the same way whether or not the account exists.
  useEffect(() => {
    if (!mutation.isSuccess) return;
    const email = form.getValues("email").trim();
    const timer = setTimeout(() => {
      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    }, 2000);
    return () => clearTimeout(timer);
  }, [mutation.isSuccess, router, form]);

  if (mutation.isSuccess) {
    return (
      <Alert className="bg-green-50 border-green-200">
        <CheckCircle className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-sm text-green-700">{t("forgot_sent")}</AlertDescription>
      </Alert>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>{t("email")}</FormLabel>
              <FormControl>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                  <Input
                    placeholder={t("forgot_email_placeholder")}
                    autoComplete="email"
                    {...field}
                    className="pl-9"
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {error && (
          <Alert variant="destructive" className="bg-red-50 text-red-700 border-red-200 py-2">
            <AlertDescription className="text-xs flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {error}
            </AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {t("forgot_sending")}
            </>
          ) : (
            t("forgot_send_code")
          )}
        </Button>
      </form>
    </Form>
  );
}

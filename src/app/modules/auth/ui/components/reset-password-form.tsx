"use client";

import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2, CheckCircle, Eye, EyeOff, AlertTriangle } from "lucide-react";
import Link from "next/link";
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
import { useConfirmPasswordReset } from "../../server/hooks/use-confirm-password-reset";
import { passwordResetErrorMessage } from "./password-reset-errors";

/** Mirrors the backend PASSWORD_REGEX: lower, upper, digit, special character, no spaces. */
const makeSchema = (t: (key: string) => string) =>
  z
    .object({
      email: z.string().trim().email(t("error_email_invalid")),
      code: z
        .string()
        .trim()
        .regex(/^\d{6,10}$/, t("reset_code_invalid_format")),
      new_password: z
        .string()
        .min(8, t("error_password_min"))
        .max(128)
        .refine((v) => !/\s/.test(v), t("password_no_spaces"))
        .refine(
          (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9\s]/.test(v),
          t("password_rules"),
        ),
      confirm_password: z.string(),
    })
    .refine((d) => d.new_password === d.confirm_password, {
      message: t("password_mismatch"),
      path: ["confirm_password"],
    });

type FormData = z.infer<ReturnType<typeof makeSchema>>;

export function ResetPasswordForm() {
  const { t } = useTranslation("auth");
  const router = useRouter();
  const mutation = useConfirmPasswordReset();
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const schema = useMemo(() => makeSchema(t), [t]);
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", code: "", new_password: "", confirm_password: "" },
  });

  // Prefill the email passed by the forgot-password page (?email=...).
  useEffect(() => {
    const email = new URLSearchParams(window.location.search).get("email");
    if (email) form.setValue("email", email);
  }, [form]);

  const onSubmit = async (data: FormData) => {
    setError(null);
    try {
      await mutation.mutateAsync({
        email: data.email,
        code: data.code,
        new_password: data.new_password,
      });
    } catch (err) {
      setError(passwordResetErrorMessage(err, t));
    }
  };

  useEffect(() => {
    if (!mutation.isSuccess) return;
    const timer = setTimeout(() => router.push("/sign-in"), 2000);
    return () => clearTimeout(timer);
  }, [mutation.isSuccess, router]);

  if (mutation.isSuccess) {
    return (
      <Alert className="bg-green-50 border-green-200">
        <CheckCircle className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-sm text-green-700">{t("reset_success")}</AlertDescription>
      </Alert>
    );
  }

  const labelClass = "text-xs font-semibold uppercase tracking-wider text-gray-500";

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel required className={labelClass}>
                {t("email")}
              </FormLabel>
              <FormControl>
                <Input autoComplete="email" placeholder={t("forgot_email_placeholder")} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem>
              <FormLabel required className={labelClass}>
                {t("reset_code_label")}
              </FormLabel>
              <FormControl>
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={10}
                  placeholder="123456"
                  className="tracking-[0.3em] font-mono"
                  {...field}
                  onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ""))}
                />
              </FormControl>
              <p className="text-xs text-muted-foreground">{t("reset_code_hint")}</p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="new_password"
          render={({ field }) => (
            <FormItem>
              <FormLabel required className={labelClass}>
                {t("new_password")}
              </FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    {...field}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    tabIndex={-1}
                    aria-label={showNew ? t("hide_password") : t("show_password")}
                  >
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </FormControl>
              <p className="text-xs text-muted-foreground">{t("password_rules")}</p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirm_password"
          render={({ field }) => (
            <FormItem>
              <FormLabel required className={labelClass}>
                {t("confirm_password")}
              </FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    {...field}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    tabIndex={-1}
                    aria-label={showConfirm ? t("hide_password") : t("show_password")}
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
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
              {t("reset_updating")}
            </>
          ) : (
            t("reset_submit")
          )}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/forgot-password" className="text-amber-600 hover:underline">
            {t("reset_request_new_code")}
          </Link>
        </p>
      </form>
    </Form>
  );
}

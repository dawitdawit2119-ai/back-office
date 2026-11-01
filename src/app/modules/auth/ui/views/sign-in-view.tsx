"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Loader2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useState, useCallback, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import CaptchaComponent from "@/components/captcha/CaptchaComponent";
import { ApiError, NETWORK_ERROR_CODE, retryAfterMinutes } from "@/lib/api";
import { ROLE_NOT_ALLOWED } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";

const makeFormSchema = (t: (key: string) => string) =>
  z.object({
    email: z.string().email(t("error_email_invalid")),
    password: z.string().min(8, t("error_password_min")),
    role: z.enum(["admin", "cs"]),
  });

type SignInFormValues = z.infer<ReturnType<typeof makeFormSchema>>;

type LoginErrorT = (key: string, opts?: Record<string, unknown>) => string;

/** Map a login failure to a message. Every failure consumes the captcha. */
function loginErrorMessage(err: unknown, t: LoginErrorT): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case "INVALID_CREDENTIALS":
        return t("error_invalid_credentials");
      case "CAPTCHA_INVALID":
      case "CAPTCHA_INCORRECT":
        return t("error_captcha_incorrect");
      case "CAPTCHA_EXPIRED":
        return t("error_captcha_expired");
      case ROLE_NOT_ALLOWED:
        return t("error_role_not_allowed");
      case "EMAIL_NOT_VERIFIED":
        return t("error_email_not_verified");
      case NETWORK_ERROR_CODE:
        return t("error_network");
    }
    if (err.status === 429) {
      return t("error_too_many_attempts", { count: retryAfterMinutes(err) });
    }
    if (err.status === 401) return t("error_invalid_credentials");
    if (err.status === 403) return err.message || t("error_role_not_allowed");
    if (err.status === 422 || err.status === 400) return err.message || t("error_generic");
    if (err.status >= 500) return t("error_server");
    return err.message || t("error_generic");
  }
  return t("error_generic");
}


export const SignInView = () => {
  const { login } = useAuth();
  const { t } = useTranslation();
  const { t: ta } = useTranslation("auth");
  const formSchema = useMemo(() => makeFormSchema(ta), [ta]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [captchaId, setCaptchaId] = useState<string>("");
  const [captchaSolution, setCaptchaSolution] = useState<string>("");
  const refreshCaptchaRef = useRef<(() => void) | null>(null);

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
      role: "cs", // default
    },
  });


  const handleCaptchaVerified = useCallback((id: string, solution: string) => {
    setCaptchaId(id);
    setCaptchaSolution(solution);
  }, []);

  const handleCaptchaError = useCallback((msg: string) => {
    setError(msg);
  }, []);

  const onSubmit = async (data: SignInFormValues) => {
    try {
      setPending(true);
      setError(null);
      await login(data.email, data.password, data.role, captchaId, captchaSolution);
    } catch (err: unknown) {
      setError(loginErrorMessage(err, ta as LoginErrorT));
      // The backend consumes the captcha on every attempt: always load a new one.
      setCaptchaSolution("");
      setCaptchaId("");
      refreshCaptchaRef.current?.();
    } finally {
      setPending(false);
    }
  };

  const selectedRole = form.watch("role");

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8 relative">
      <div className="absolute top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>
      <div className="flex flex-col gap-6 w-full max-w-[900px] mx-auto">
        <Card className="overflow-hidden border-none shadow-2xl bg-white">
          <CardContent className="grid p-0 md:grid-cols-2 min-h-[600px]">
            {/* Left Side: Form */}
            <div className="p-8 md:p-12 flex flex-col justify-center bg-white order-2 md:order-1">
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-6"
                >
                  <div className="space-y-2">
                    <h1 className="text-3xl font-bold tracking-tight text-brand-primary">
                      {t('auth.login')}
                    </h1>
                    <p className="text-muted-foreground text-sm">
                      {t('auth.login_description')}
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div
                      role="radiogroup"
                      aria-label={ta("portal_label")}
                      className="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1"
                    >
                      {(["cs", "admin"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          role="radio"
                          aria-checked={selectedRole === r}
                          disabled={pending}
                          onClick={() => form.setValue("role", r)}
                          className={cn(
                            "h-9 rounded-md text-xs font-semibold transition-colors",
                            selectedRole === r
                              ? "bg-white text-brand-primary shadow-sm"
                              : "text-gray-500 hover:text-gray-700",
                          )}
                        >
                          {r === "cs" ? ta("portal_cs") : ta("portal_admin")}
                        </button>
                      ))}
                    </div>

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                            {t('auth.email')}
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 pt-0.5 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                              <Input
                                placeholder={t('auth.email_placeholder', 'name@wetruck.com')}
                                {...field}
                                className="pl-9 h-11 border border-gray-200 focus-visible:border-brand-primary focus-visible:ring-1 focus-visible:ring-brand-primary focus-visible:ring-offset-0"
                              />
                            </div>
                          </FormControl>
                          <FormMessage className="text-xs" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between">
                            <FormLabel required className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                              {t('auth.password')}
                            </FormLabel>
                            <Link
                              href="/forgot-password"
                              className="text-xs text-amber-600 hover:underline"
                            >
                              {t('auth.forgot_password')}
                            </Link>
                          </div>
                          <FormControl>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                              <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                {...field}
                                className="pl-9 pr-10 h-11 border border-gray-200 focus-visible:border-brand-primary focus-visible:ring-1 focus-visible:ring-brand-primary focus-visible:ring-offset-0 transition-all"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-brand-primary transition-colors"
                                tabIndex={-1}
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage className="text-xs" />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* CAPTCHA Component */}
                  <div className="pt-2">
                    <CaptchaComponent
                      onCaptchaVerified={handleCaptchaVerified}
                      onError={handleCaptchaError}
                      disabled={pending}
                      isLoading={pending}
                      deferVerification={true}
                      onRefreshReady={(refreshFn) => {
                        refreshCaptchaRef.current = refreshFn;
                      }}
                    />
                  </div>

                  {error && (
                    <Alert variant="destructive" className="bg-red-50 text-red-700 border-red-200 py-2">
                      <AlertDescription className="text-xs flex items-center gap-2 font-medium">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        {error}
                      </AlertDescription>
                    </Alert>
                  )}



                  <Button
                    type="submit"
                    className="w-full h-11 bg-brand-primary hover:bg-brand-primary/90 text-white transition-all shadow-md active:scale-[0.98]"
                    disabled={
                      pending ||
                      !captchaId ||
                      captchaSolution.trim().length === 0
                    }
                  >
                    {pending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {t('auth.authenticating')}
                      </>
                    ) : (
                      t('auth.signin_button')
                    )}
                  </Button>

                </form>
              </Form>
            </div>

            {/* Right Side: Visual/Brand with Background Image */}
            <div className="relative hidden md:flex flex-col items-center justify-center p-12 overflow-hidden bg-brand-primary order-1 md:order-2">
              <div className="absolute inset-0 z-0">
                <Image
                  src="https://www.wetruck.ai/images/car/4.png"
                  alt="Logistics Background"
                  fill
                  className="object-cover opacity-60 mix-blend-multiply"
                  priority
                />
              </div>
              <div className="relative z-10 flex flex-col items-center justify-center text-center space-y-6 w-full h-full">
                <div className="bg-white/95 p-8 rounded-3xl shadow-2xl backdrop-blur-sm">
                  <Image
                    src="/images/welogo.png"
                    alt="WeTruck Logo"
                    width={180}
                    height={180}
                    className="object-contain"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-gray-400">
          &copy; {new Date().getFullYear()} {t('common.company_name', 'WeTruck TechEnable Solutions PLC.')}
        </p>
      </div>
    </div >
  );
};

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  OctagonAlert,
  Loader2,
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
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
import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import CaptchaComponent from "@/components/captcha/CaptchaComponent";

const formSchema = z.object({
  email: z.string().email("Please enter a valid business email"),
  password: z.string().min(6, {
    message: "Password must be at least 6 characters",
  }),
  role: z.enum(["admin", "cs"]),
});


export const SignInView = () => {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [captchaId, setCaptchaId] = useState<string>("");
  const [captchaSolution, setCaptchaSolution] = useState<string>("");
  const refreshCaptchaRef = useRef<(() => void) | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
      role: "admin", // default
    },
  });


  const handleCaptchaVerified = useCallback((id: string, solution: string) => {
    setCaptchaId(id);
    setCaptchaSolution(solution);
  }, []);

  const handleCaptchaError = useCallback((msg: string) => {
    // Make captcha errors more user-friendly
    const lowerMsg = msg.toLowerCase();
    if (
      lowerMsg.includes("captcha") ||
      lowerMsg.includes("security code")
    ) {
      setError(
        "Unable to load security code. Please refresh the page and try again."
      );
    } else {
      setError(msg);
    }
  }, []);

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    try {
      setPending(true);
      setError(null);

      await login(
        data.email,
        data.password,
        data.role,
        captchaId,
        captchaSolution
      );
    } catch (err) {
      // Get error message from auth context (already user-friendly)
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred";
      const lowerErrorMessage = errorMessage.toLowerCase();

      // Use the error message directly if it's already user-friendly
      // Otherwise, map it to a friendly message

      // CAPTCHA errors - check first and refresh captcha
      if (
        lowerErrorMessage.includes("captcha") ||
        lowerErrorMessage.includes("security code") ||
        lowerErrorMessage.includes("incorrect captcha") ||
        lowerErrorMessage.includes("invalid captcha") ||
        lowerErrorMessage.includes("captcha expired") ||
        lowerErrorMessage.includes("captcha verification") ||
        (lowerErrorMessage.includes("400") &&
          (lowerErrorMessage.includes("captcha") ||
            lowerErrorMessage.includes("code")))
      ) {
        setError(
          "The security code you entered is incorrect. Please enter the code from the new image below."
        );
        // Refresh captcha on error
        setCaptchaSolution("");
        setCaptchaId("");
        // Trigger captcha refresh
        if (refreshCaptchaRef.current) {
          refreshCaptchaRef.current();
        }
        return;
      }

      // Network/Connection errors
      if (
        lowerErrorMessage.includes("failed to fetch") ||
        lowerErrorMessage.includes("network error") ||
        lowerErrorMessage.includes("cannot connect") ||
        lowerErrorMessage.includes("connection")
      ) {
        setError(
          "Unable to connect to the server. Please check your internet connection and try again."
        );
      }
      // Invalid credentials (but not captcha)
      else if (
        lowerErrorMessage.includes("invalid email") ||
        lowerErrorMessage.includes("invalid password") ||
        lowerErrorMessage.includes("incorrect password") ||
        lowerErrorMessage.includes("wrong password") ||
        lowerErrorMessage.includes("credentials") ||
        (lowerErrorMessage.includes("invalid") &&
          !lowerErrorMessage.includes("captcha")) ||
        (lowerErrorMessage.includes("incorrect") &&
          !lowerErrorMessage.includes("captcha")) ||
        lowerErrorMessage.includes("401")
      ) {
        setError(
          "The email or password you entered is incorrect. Please check your credentials and try again."
        );
      }
      // Account-related errors
      else if (
        lowerErrorMessage.includes("not found") ||
        lowerErrorMessage.includes("doesn't exist") ||
        lowerErrorMessage.includes("user not found")
      ) {
        setError(
          "No account found with this email address. Please check your email or contact support."
        );
      } else if (
        lowerErrorMessage.includes("disabled") ||
        lowerErrorMessage.includes("suspended") ||
        lowerErrorMessage.includes("inactive")
      ) {
        setError(
          "Your account has been disabled. Please contact support for assistance."
        );
      }
      // Server errors
      else if (
        lowerErrorMessage.includes("500") ||
        lowerErrorMessage.includes("server error") ||
        lowerErrorMessage.includes("internal server")
      ) {
        setError("A server error occurred. Please try again in a few moments.");
      }
      // Rate limiting
      else if (
        lowerErrorMessage.includes("too many") ||
        lowerErrorMessage.includes("rate limit") ||
        lowerErrorMessage.includes("429")
      ) {
        setError(
          "Too many login attempts. Please wait a few minutes before trying again."
        );
      }
      // Generic fallback - use the error message from API if available
      else {
        // If the error message is already user-friendly, use it
        // Otherwise, show a generic message
        if (
          errorMessage.length > 0 &&
          !errorMessage.includes("Invalid credentials") &&
          !errorMessage.includes("Login failed")
        ) {
          setError(errorMessage);
        } else {
          setError(
            "Login failed. Please check your credentials and try again. If the problem persists, contact support."
          );
        }
      }
    } finally {
      setPending(false);
    }
  };


  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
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
                      Sign In
                    </h1>
                    <p className="text-muted-foreground text-sm">
                      Enter your credentials to manage freight operations.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                            Work Email
                          </FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 pt-0.5 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                              <Input
                                placeholder="name@wetruck.com"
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
                            <FormLabel className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                              Password
                            </FormLabel>
                            <Link
                              href="/forgot-password"
                              className="text-xs text-amber-600 hover:underline"
                            >
                              Forgot?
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
                    <Alert
                      variant="destructive"
                      className="py-2 px-3 border-red-100 bg-red-50"
                    >
                      <div className="flex items-center gap-2">
                        <OctagonAlert className="h-4 w-4" />
                        <AlertDescription className="text-xs font-medium">
                          {error}
                        </AlertDescription>
                      </div>
                    </Alert>
                  )}
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                          Login As
                        </FormLabel>
                        <FormControl>
                          <div className="flex gap-4 mt-1">
                            <label className="flex items-center gap-2 cursor-pointer text-sm">
                              <input
                                type="radio"
                                value="admin"
                                checked={field.value === "admin"}
                                onChange={() => field.onChange("admin")}
                                className="accent-brand-primary"
                              />
                              Admin
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer text-sm">
                              <input
                                type="radio"
                                value="cs"
                                checked={field.value === "cs"}
                                onChange={() => field.onChange("cs")}
                                className="accent-brand-primary"
                              />
                              CS
                            </label>
                          </div>
                        </FormControl>
                        <FormMessage className="text-xs" />
                      </FormItem>
                    )}
                  />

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
                        Authenticating...
                      </>
                    ) : (
                      "Sign In to Dashboard"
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
          &copy; {new Date().getFullYear()} WeTruck TechEnable Solutions PLC.
        </p>
      </div>
    </div>
  );
};

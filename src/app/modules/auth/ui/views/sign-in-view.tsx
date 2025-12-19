"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRouter } from "next/navigation";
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
import { useState } from "react";
import Image from "next/image";

const formSchema = z.object({
  email: z.string().email("Please enter a valid business email"),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});

export const SignInView = () => {
  const router = useRouter();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    try {
      setPending(true);
      setError(null);

      await login(data.email, data.password);
    } catch (err: any) {
      setError(err.message || "Invalid email or password. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="flex flex-col gap-6 w-full max-w-[900px] mx-auto">
        <Card className="overflow-hidden border-none shadow-2xl bg-white">
          <CardContent className="grid p-0 md:grid-cols-2 min-h-[550px]">
            {/* Left Side: Form */}
            <div className="p-8 md:p-12 flex flex-col justify-center">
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
                                className="pl-9 h-11 border border-gray-200 focus-visible:border-brand-secondary focus-visible:ring-1 focus-visible:ring-brand-secondary focus-visible:ring-offset-0"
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
                            <a
                              href="#"
                              className="text-xs text-brand-secondary hover:text-brand-primary hover:underline"
                            >
                              Forgot?
                            </a>
                          </div>
                          <FormControl>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                              <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                {...field}
                                className="pl-9 pr-10 h-11 border border-gray-200 focus-visible:border-brand-secondary focus-visible:ring-1 focus-visible:ring-brand-secondary focus-visible:ring-offset-0 transition-all"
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

                  <Button
                    type="submit"
                    className="w-full h-11 bg-brand-primary hover:bg-brand-secondary text-white transition-all shadow-md active:scale-[0.98]"
                    disabled={pending}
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

                  {/* Demo Box - Stylized as a hint */}
                  <div className="rounded-lg border border-dashed border-brand-accent/70 bg-brand-accent/20 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldCheck className="h-4 w-4 text-brand-primary" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-brand-primary">
                        Development Access
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-brand-primary">
                      <div>
                        <p className="font-semibold opacity-70 italic">
                          Admin User
                        </p>
                        <p>admin@wetruck.com</p>
                        <p className="text-[10px] opacity-60">
                          Password: admin123
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold opacity-70 italic">
                          CS User
                        </p>
                        <p>cs@wetruck.com</p>
                        <p className="text-[10px] opacity-60">
                          Password: cs1234
                        </p>
                      </div>
                    </div>
                  </div>
                </form>
              </Form>
            </div>

            {/* Right Side: Visual/Brand */}
            <div className="relative hidden md:flex flex-col items-center justify-center p-12 overflow-hidden bg-brand-secondary">
              {/* Background Pattern Overlay */}
              <div
                className="absolute inset-0 opacity-10"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                }}
              />

              <div className="relative z-10 flex flex-col items-center justify-center text-center space-y-6 w-full h-full">
                <div className="bg-white p-8 rounded-3xl backdrop-blur-sm border border-white/20 shadow-2xl">
                  <Image
                    src="/images/welogo.png"
                    alt="WeTruck Logo"
                    width={180}
                    height={180}
                    className="object-contain"
                  />
                </div>

                <div className="space-y-2">
                  <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
                    Move Forward, Go Wide!
                  </h2>
                  <div className="h-1.5 w-16 bg-brand-accent mx-auto rounded-full" />
                </div>

                <p className="text-white/80 text-base max-w-[280px] leading-relaxed">
                  The next generation of freight management and logistics
                  coordination.
                </p>
              </div>

              {/* Bottom Accent */}
              <div className="absolute bottom-8 left-8 right-8 z-10">
                <div className="flex justify-between items-center text-[10px] text-white/40 uppercase tracking-[0.2em]">
                  <span className="font-bold text-xl text-white/70">
                    Logistics
                  </span>
                  <span className="text-xl text-white">•</span>
                  <span className="font-bold text-xl text-white/70">
                    Efficiency
                  </span>
                  <span className="text-xl">•</span>
                  <span className="font-bold text-xl text-white/70">
                    Control
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer Links */}
        <p className="text-center text-xs text-gray-400">
          &copy; {new Date().getFullYear()} WeTruck TechEnable Solutions PLC.
          <a
            href="#"
            className="ml-2 hover:text-brand-primary underline underline-offset-4"
          >
            Terms
          </a>
          <span className="mx-2">•</span>
          <a
            href="#"
            className="hover:text-brand-primary underline underline-offset-4"
          >
            Privacy
          </a>
        </p>
      </div>
    </div>
  );
};

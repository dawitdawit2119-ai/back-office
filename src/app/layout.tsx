import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "@/tracing";
import { AuthProvider } from "@/contexts/auth-context";
import { ReactQueryProvider } from "@/components/provider/react-query-provider";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/components/provider/i18n-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// We pull the URL directly. 
// If it's missing, we provide a fallback to prevent build failure,
// though NEXT_PUBLIC_APP_URL should be set in production.
const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl), 
  title: "WeTruck - Admin & CS Portal",
  description: "Freight Operations Management System for WeTruck TechEnable Solutions PLC",
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "WeTruck - Admin & CS Portal",
    description: "Freight Operations Management System for WeTruck TechEnable Solutions PLC",
    url: siteUrl,
    siteName: "WeTruck Admin & CS Portal",
    images: [{ url: "/favicon.ico", width: 32, height: 32, alt: "WeTruck" }],
    locale: "en",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "WeTruck - Admin & CS Portal",
    description: "Freight Operations Management System for WeTruck TechEnable Solutions PLC",
    images: ["/favicon.ico"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <I18nProvider>
          <ReactQueryProvider>
            <AuthProvider>{children}</AuthProvider>
          </ReactQueryProvider>
        </I18nProvider>

        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
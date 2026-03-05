import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy - WeTruck",
  description:
    "Privacy Policy for Wetruck Transporter and Wetruck Shipper apps. How we collect, use, and protect your information.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header - matches auth pages DNA */}
      <header className="border-b border-gray-200 bg-white/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link
            href="/sign-in"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-brand-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sign In
          </Link>
          <Link href="/sign-in" className="flex-shrink-0">
            <Image
              src="/images/welogo.png"
              alt="WeTruck"
              width={120}
              height={40}
              className="h-10 w-auto object-contain"
            />
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12">
        <article className="space-y-4 text-foreground">
          <h1 className="text-3xl font-bold tracking-tight text-[#1a1a1a] mb-2">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-foreground mb-8">
            <strong>Effective Date: March 03, 2026</strong>
          </p>

          <p className="mb-6">
            Wetruck (operated by WETRUCK TECHENABLE SOLUTIONS PLC)
            (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) built the{" "}
            <strong>Wetruck Transporter</strong> and{" "}
            <strong>Wetruck Shipper</strong> mobile applications (the
            &quot;Apps&quot;). These Apps provide a free digital marketplace
            platform that connects shippers (cargo owners) with transporters
            (truck operators) for efficient freight and heavy truck logistics
            across East Africa, primarily Ethiopia.
          </p>

          <p className="mb-6">
            The platform is free to download and use. Transporters pay a
            commission to Wetruck only when they successfully secure and
            complete an order from a shipper.
          </p>

          <p className="mb-8">
            This Privacy Policy explains how we collect, use, disclose, and
            protect your information when you use our Apps. By using the Apps,
            you agree to this policy.
          </p>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            1. Information We Collect
          </h2>
          <p className="mb-4">We collect the following information:</p>
          <ul className="list-disc pl-6 space-y-2 mb-6 text-muted-foreground">
            <li>
              <strong>Account &amp; Personal Information</strong>: full name,
              email address, phone number, date of birth, profile photo,
              password (encrypted), company/business name, business registration
              details.
            </li>
            <li>
              <strong>Transporter-Specific Data</strong>: vehicle type, make,
              model, license plate, loading capacity, driver&apos;s license/ID
              documents, insurance information.
            </li>
            <li>
              <strong>Shipper-Specific Data</strong>: cargo owner or business
              details.
            </li>
            <li>
              <strong>Location Data</strong>: precise GPS location (to match
              nearby transporters, show available loads, enable real-time
              shipment tracking, and optimize routes). You can disable location
              sharing in your device or app settings.
            </li>
            <li>
              <strong>Photos, Media &amp; Files</strong>: uploaded documents
              (ID, vehicle photos, cargo photos, proof of delivery).
            </li>
            <li>
              <strong>User Content</strong>: load postings (pickup/delivery
              addresses, cargo description, weight, special requirements), bids,
              in-app messages/chats.
            </li>
            <li>
              <strong>Payment Information</strong>: when a transporter pays
              commission, billing and payment details are processed by
              third-party secure gateways (we do not store full card or bank
              account numbers).
            </li>
            <li>
              <strong>Device &amp; Usage Data</strong>: device model, OS
              version, IP address, app version, crash reports, usage analytics.
            </li>
          </ul>

          <p className="mb-4">
            We also use the following third-party services that may collect
            information:
          </p>
          <ul className="list-disc pl-6 space-y-2 mb-8 text-muted-foreground">
            <li>Telebirr (secure payment processing)</li>
            <li>Email notification services</li>
          </ul>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            2. How We Use Your Information
          </h2>
          <ul className="list-disc pl-6 space-y-2 mb-8 text-muted-foreground">
            <li>Register and verify your account</li>
            <li>Match shippers with suitable nearby transporters</li>
            <li>Process orders, bids, and commission payments</li>
            <li>Provide real-time shipment tracking</li>
            <li>
              Enable in-app communication between shippers and transporters
            </li>
            <li>Send email notifications and improve service quality</li>
            <li>
              Detect fraud, ensure safety, and comply with legal obligations
            </li>
            <li>Analyze usage to enhance the platform</li>
          </ul>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            3. Sharing Your Information
          </h2>
          <p className="mb-4">
            We do <strong>not</strong> sell your personal data.
          </p>
          <p className="mb-4">We may share information with:</p>
          <ul className="list-disc pl-6 space-y-2 mb-8 text-muted-foreground">
            <li>
              Other users on the platform (only necessary details after a match,
              e.g., contact info or load details shared securely via the app)
            </li>
            <li>
              Third-party service providers (under strict contracts) for
              hosting, payments, email notifications, and analytics
            </li>
            <li>
              Authorities or regulators when required by law (including
              Ethiopian authorities)
            </li>
            <li>
              Successors in the event of merger, acquisition, or sale of the
              company
            </li>
          </ul>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            4. Data Security
          </h2>
          <p className="mb-8 text-muted-foreground">
            We use industry-standard security measures (encryption, access
            controls, secure servers) to protect your data. However, no system
            is 100% secure.
          </p>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            5. Data Retention
          </h2>
          <p className="mb-8 text-muted-foreground">
            We retain your data only as long as necessary to provide the
            service, fulfill legal obligations, or resolve disputes. You may
            request deletion of your account and data at any time (subject to
            legal requirements).
          </p>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            6. Your Rights
          </h2>
          <p className="mb-4 text-muted-foreground">
            You have the right to access, correct, update, or delete your
            personal data. You may also object to or restrict certain
            processing.
          </p>
          <p className="mb-8 text-muted-foreground">
            We comply with the Ethiopian Data Protection Proclamation No.
            1321/2024, GDPR (for EU users), and other applicable laws. To
            exercise your rights, contact us using the details below.
          </p>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            7. Children&apos;s Privacy
          </h2>
          <p className="mb-8 text-muted-foreground">
            The Apps are not intended for children under 13 years old. We do not
            knowingly collect data from children under 13. If we become aware of
            such data, we will delete it immediately.
          </p>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            8. Changes to This Privacy Policy
          </h2>
          <p className="mb-8 text-muted-foreground">
            We may update this policy from time to time. The new effective date
            will be posted at the top. Continued use of the Apps after changes
            constitutes your acceptance of the updated policy.
          </p>

          <h2 className="text-xl font-semibold text-[#1a1a1a] mt-10 mb-4">
            9. Contact Us
          </h2>
          <p className="mb-4 text-muted-foreground">
            If you have any questions about this Privacy Policy or your data,
            please contact us at:
          </p>
          <p className="mb-2 text-muted-foreground">
            <strong>Email:</strong> support@wetruck.ai
          </p>
          <p className="mb-8 text-muted-foreground">
            <strong>Address:</strong> WETRUCK TECHENABLE SOLUTIONS PLC, Addis
            Ababa, Ethiopia
          </p>

          <p className="text-sm text-muted-foreground">
            Last updated: March 03, 2026
          </p>
        </article>
      </main>

      {/* Footer - matches auth pages */}
      <footer className="border-t border-gray-200 py-4 mt-auto">
        <p className="text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} WeTruck TechEnable Solutions PLC.
        </p>
      </footer>
    </div>
  );
}

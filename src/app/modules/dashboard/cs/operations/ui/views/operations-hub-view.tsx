"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  Bell,
  Gauge,
  Hourglass,
  MapPinned,
  Send,
  ShieldAlert,
  Siren,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "../components/shared";

const SECTIONS: { href: string; icon: LucideIcon; title: string; description: string; ns?: string }[] = [
  { href: "/dashboard/cs/operations/alerts", icon: Siren, title: "alerts_title", description: "alerts_card" },
  { href: "/dashboard/cs/claims", icon: ShieldAlert, title: "claims_card_title", description: "claims_card" },
  { href: "/dashboard/cs/operations/demurrage", icon: Hourglass, title: "demurrage_title", description: "demurrage_card" },
  { href: "/dashboard/cs/operations/telegram-uploads", icon: Send, title: "telegram_title", description: "telegram_card" },
  { href: "/dashboard/cs/operations/scorecards", icon: Gauge, title: "scorecards_title", description: "scorecards_card" },
  { href: "/dashboard/cs/operations/geofences", icon: MapPinned, title: "geofences_title", description: "geofences_card" },
  { href: "/dashboard/cs/operations/notifications", icon: Bell, title: "notifications_title", description: "notifications_card" },
];

export function OperationsHubView() {
  const { t } = useTranslation("operations");
  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader title={t("operations_title")} description={t("operations_description")} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="group flex gap-3 rounded-lg border bg-background p-4 transition-colors hover:border-primary/50 hover:bg-muted/40"
          >
            <s.icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
            <div>
              <div className="font-semibold group-hover:text-primary">{t(s.title)}</div>
              <p className="mt-1 text-sm text-muted-foreground">{t(s.description)}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

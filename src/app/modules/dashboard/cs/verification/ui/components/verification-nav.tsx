"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { VERIFICATION_BASE } from "../../lib/constants";

const LINKS = [
  { key: "nav_queue", href: VERIFICATION_BASE, exact: true },
  { key: "nav_settings", href: `${VERIFICATION_BASE}/settings` },
];

export function VerificationNav() {
  const { t } = useTranslation("verification");
  const pathname = usePathname() ?? "";
  return (
    <nav aria-label={t("nav_label")} className="-mx-1 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-b px-1">
        {LINKS.map((link) => {
          const active = link.exact ? pathname === link.href || pathname === `${link.href}/` : pathname.startsWith(link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-block whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                  active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t(link.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

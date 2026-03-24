"use client";

import React from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";

import { LanguageSwitcher } from "@/components/language-switcher";

export function PersistentHeader() {
    return (
        <header className="h-14 w-full border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md sticky top-0 z-[100] flex items-center justify-between px-4 md:px-6">
            <SidebarTrigger className="-ml-1 scale-110" />
            <div className="flex items-center gap-4">
                <LanguageSwitcher />
            </div>
        </header>
    );
}

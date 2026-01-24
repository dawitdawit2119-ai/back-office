"use client";

import React from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function PersistentHeader() {
    return (
        <header className="h-14 w-full border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md sticky top-0 z-[100] flex items-center px-4 md:px-6">
            <SidebarTrigger className="-ml-1 scale-110" />
        </header>
    );
}

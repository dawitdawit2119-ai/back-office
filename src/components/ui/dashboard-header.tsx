import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, RefreshCw, Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onRefresh: () => void;
  onExport: () => void;
  isRefreshing: boolean;
}

import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/language-switcher";

export function DashboardHeader({
  searchQuery,
  onSearchChange,
  onRefresh,
  onExport,
  isRefreshing,
}: DashboardHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4 p-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 sm:flex-row sm:items-center sm:justify-between sticky top-0 z-30">
      <div className="flex items-center gap-4 flex-1">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <Input
            placeholder={t('common.search')}
            className="pl-9 bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 focus-visible:ring-brand-primary"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <LanguageSwitcher />
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
          disabled={isRefreshing}
        >
          <RefreshCw
            className={cn("size-4 mr-2", isRefreshing && "animate-spin")}
          />
          {t('common.refresh', 'Refresh')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onExport}
          className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
        >
          <Download className="size-4 mr-2" />
          {t('common.export', 'Export')}
        </Button>
      </div>
    </div>
  );
}

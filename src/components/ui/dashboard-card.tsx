import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface DashboardCardProps {
  stat: {
    title: string;
    value: string;
    change: string;
    changeType: "positive" | "negative";
    icon: LucideIcon;
    color: string;
    bgColor: string;
  };
}

export function DashboardCard({ stat }: DashboardCardProps) {
  const Icon = stat.icon;

  return (
    <Card className="overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className={cn("p-2 rounded-lg", stat.bgColor)}>
            <Icon className={cn("size-5", stat.color)} />
          </div>
          <span className={cn(
            "text-xs font-semibold px-2 py-1 rounded-full",
            stat.changeType === "positive"
              ? "bg-brand-primary/10 text-brand-primary dark:bg-brand-primary/20 dark:text-brand-accent"
              : "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400"
          )}>
            {stat.change}
          </span>
        </div>
        <div className="mt-4">
          <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">{stat.title}</h3>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">{stat.value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

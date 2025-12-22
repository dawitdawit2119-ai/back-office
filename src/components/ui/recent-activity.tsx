import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, User, Star, AlertCircle } from "lucide-react";

const activities = [
  { id: 1, type: 'order', text: 'New order #1234 created', time: '2 mins ago', icon: Package },
  { id: 2, type: 'user', text: 'New transporter registered', time: '15 mins ago', icon: User },
  { id: 3, type: 'review', text: '5-star review received', time: '1 hour ago', icon: Star },
  { id: 4, type: 'alert', text: 'Storage reaching limit', time: '2 hours ago', icon: AlertCircle },
];

export function RecentActivity() {
  return (
    <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
      <CardHeader>
        <CardTitle className="text-sm font-bold uppercase tracking-widest text-zinc-500">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {activities.map((activity) => {
          const Icon = activity.icon;
          return (
            <div key={activity.id} className="flex gap-3">
              <div className="size-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                <Icon className="size-4 text-zinc-900 dark:text-zinc-100" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{activity.text}</p>
                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase tracking-tighter">{activity.time}</p>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/button"; // Reusing button as badge for simplicity or use a real badge if it exists

export function SystemStatus() {
  const systems = [
    { name: "Main API", status: "online" },
    { name: "Database", status: "online" },
    { name: "Auth Service", status: "online" },
    { name: "File Storage", status: "warning" },
  ];

  return (
    <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
      <CardHeader>
        <CardTitle className="text-sm font-bold uppercase tracking-widest text-zinc-500">System Status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {systems.map((system) => (
          <div key={system.name} className="flex items-center justify-between">
            <span className="text-sm text-zinc-700 dark:text-zinc-300 font-medium">{system.name}</span>
            <div className="flex items-center gap-2">
              <div className={`size-2 rounded-full ${system.status === 'online' ? 'bg-zinc-900 dark:bg-zinc-100' : 'bg-red-500'}`} />
              <span className="text-xs uppercase font-bold tracking-tight text-zinc-500">
                {system.status}
              </span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

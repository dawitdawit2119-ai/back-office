import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface UsersTableProps {
  onAddUser: () => void;
  users?: Array<{
    id: number;
    name: string;
    role: string;
    status: string;
    lastActive: string;
  }>;
}

export function UsersTable({ onAddUser, users = [] }: UsersTableProps) {
  return (
    <Card className="border-zinc-200 dark:border-zinc-800 bg-card shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold uppercase tracking-widest text-zinc-500">System Users</CardTitle>
        <Button variant="ghost" size="sm" onClick={onAddUser} className="text-xs uppercase tracking-widest font-bold">
          View All
        </Button>
      </CardHeader>
      <CardContent>
        {/* Mobile View */}
        <div className="grid grid-cols-1 gap-4 md:hidden">
          {users.map((user) => (
            <div key={user.id} className="p-4 border rounded-lg bg-zinc-50 dark:bg-zinc-900/50 space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-zinc-900 dark:text-zinc-100">{user.name}</span>
                <span className={cn(
                  "text-[9px] uppercase font-bold tracking-tight px-1.5 py-0.5 rounded",
                  user.status === 'active'
                    ? "bg-brand-primary text-white"
                    : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
                )}>
                  {user.status}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">{user.role}</span>
                <span className="text-zinc-400">{user.lastActive}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800">
                <th className="pb-3 font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">User</th>
                <th className="pb-3 font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">Role</th>
                <th className="pb-3 font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">Status</th>
                <th className="pb-3 font-semibold text-zinc-400 uppercase text-[10px] tracking-widest">Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/50">
                  <td className="py-3 font-medium text-zinc-900 dark:text-zinc-100">{user.name}</td>
                  <td className="py-3 text-zinc-500 dark:text-zinc-400 font-medium">{user.role}</td>
                  <td className="py-3">
                    <span className={cn(
                      "text-[9px] uppercase font-bold tracking-tight px-1.5 py-0.5 rounded",
                      user.status === 'active'
                        ? "bg-brand-primary text-white"
                        : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
                    )}>
                      {user.status}
                    </span>
                  </td>
                  <td className="py-3 text-zinc-400 dark:text-zinc-500 text-[10px]">{user.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

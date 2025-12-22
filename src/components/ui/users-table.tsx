import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const users = [
  { id: 1, name: 'Abebe Bikila', role: 'Admin', status: 'active', lastActive: '2 mins ago' },
  { id: 2, name: 'Kebede Molla', role: 'Transporter', status: 'active', lastActive: '10 mins ago' },
  { id: 3, name: 'Saba Tadesse', role: 'Shipper', status: 'inactive', lastActive: '1 day ago' },
  { id: 4, name: 'Dani Belay', role: 'CS Team', status: 'active', lastActive: '5 mins ago' },
];

interface UsersTableProps {
  onAddUser: () => void;
}

export function UsersTable({ onAddUser }: UsersTableProps) {
  return (
    <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold uppercase tracking-widest text-zinc-500">System Users</CardTitle>
        <Button variant="ghost" size="sm" onClick={onAddUser} className="text-xs uppercase tracking-widest font-bold">
          View All
        </Button>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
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
                        ? "bg-zinc-900 text-white dark:bg-white dark:text-black" 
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

// Helper function to resolve 'cn'
function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UserPlus, FileDown, ShieldCheck } from "lucide-react";

interface QuickActionsProps {
  onAddUser: () => void;
  onExport: () => void;
}

export function QuickActions({ onAddUser, onExport }: QuickActionsProps) {
  return (
    <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
      <CardHeader>
        <CardTitle className="text-sm font-bold uppercase tracking-widest text-zinc-500">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        <Button
          variant="outline"
          className="justify-start border-zinc-200 dark:border-zinc-800 hover:bg-brand-primary/10 hover:text-brand-primary hover:border-brand-primary/20"
          onClick={onAddUser}
        >
          <UserPlus className="size-4 mr-2" />
          Add New User
        </Button>
        <Button
          variant="outline"
          className="justify-start border-zinc-200 dark:border-zinc-800 hover:bg-brand-primary/10 hover:text-brand-primary hover:border-brand-primary/20"
          onClick={onExport}
        >
          <FileDown className="size-4 mr-2" />
          Export Report
        </Button>
        <Button
          variant="outline"
          className="justify-start border-zinc-200 dark:border-zinc-800 hover:bg-brand-primary/10 hover:text-brand-primary hover:border-brand-primary/20"
        >
          <ShieldCheck className="size-4 mr-2" />
          Security Audit
        </Button>
      </CardContent>
    </Card>
  );
}

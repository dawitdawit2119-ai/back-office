import Link from "next/link";
import { Mail, Phone } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function OrganizationTable({ data = [], loading }: any) {
  if (loading) {
    return <div className="py-10 text-center">Loading organizations...</div>;
  }

  if (!data.length) {
    return (
      <div className="py-10 text-center text-muted-foreground">
        No organizations found
      </div>
    );
  }

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-muted-foreground">
          <th className="py-3 text-left">Name</th>
          <th>Type</th>
          <th>Email</th>
          <th>Phone</th>
          <th />
        </tr>
      </thead>

      <tbody>
        {data.map((org: any) => (
          <tr
            key={org.id}
            className="border-b hover:bg-muted/40 transition"
          >
            <td className="py-3 font-medium">{org.name}</td>

            <td>
              <Badge variant="secondary">{org.type}</Badge>
            </td>

            <td>
              {org.email && (
                <span className="flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  {org.email}
                </span>
              )}
            </td>

            <td>
              {org.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {org.phone}
                </span>
              )}
            </td>

            <td className="text-right">
              <Button asChild variant="ghost" size="sm">
                <Link href={`/dashboard/cs/organizations/${org.id}`}>
                  View
                </Link>
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

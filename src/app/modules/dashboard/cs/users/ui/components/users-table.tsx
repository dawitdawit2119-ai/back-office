"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { User } from "../../server/types";

export function UsersTable({
  users,
  loading,
}: {
  users: User[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <p className="text-sm text-muted-foreground">
        Loading users…
      </p>
    );
  }

  if (users.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No users found
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Username</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Created</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {users.map((u) => (
          <TableRow key={u.id}>
            <TableCell>{u.username}</TableCell>
            <TableCell>{u.email}</TableCell>
            <TableCell>{u.phone ?? "—"}</TableCell>
            <TableCell className="capitalize">
              {u.user_type}
            </TableCell>
            <TableCell className="capitalize">
              {u.status}
            </TableCell>
            <TableCell>
              {new Date(u.created_at).toLocaleDateString()}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

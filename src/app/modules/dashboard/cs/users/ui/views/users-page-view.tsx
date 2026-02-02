"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useUsers } from "../../hooks/use-users";
import { UsersTable } from "../components/users-table";
import { UserRegisterModal } from "../components/user-register-modal";

export default function UsersPageView() {
  const { data, isLoading } = useUsers();
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          User Management
        </h1>

        <Button onClick={() => setOpen(true)}>
          Register User
        </Button>
      </div>

      <UsersTable
        users={data?.items ?? []}
        loading={isLoading}
      />

      <UserRegisterModal
        open={open}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

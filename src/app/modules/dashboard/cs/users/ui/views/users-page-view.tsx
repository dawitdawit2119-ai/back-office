"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useUsers } from "../../hooks/use-users";
import { UsersTable } from "../components/users-table";
import { UserRegisterModal } from "../components/user-register-modal";

export default function UsersPageView() {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useUsers({
    page,
    per_page: 20,
  });

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">
          User Management
        </h1>

        <Button onClick={() => setOpen(true)}>
          Register User
        </Button>
      </div>

      {/* Table */}
      <UsersTable
        users={data?.items ?? []}
        loading={isLoading}
        page={data?.page ?? 1}
        pages={data?.pages ?? 1}
        onPageChange={setPage}
      />

      {/* Modal */}
      <UserRegisterModal
        open={open}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw } from "lucide-react";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { OrganizationTable } from "../components/organization-table";
import { OrganizationFormModal } from "../components/organization-form-modal";
import { OrganizationDeleteModal } from "../components/organization-delete-modal";

import { useOrganizations } from "../../hooks/use-organizations";
import api from "@/lib/api";


export type Organization = {
  id: number;
  name: string | null;
  type: "shipper" | "transporter" | "backoffice";
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
};


export default function OrganizationManagementView() {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [orgToDelete, setOrgToDelete] = useState<Organization | null>(null);

  const {
    organizations,
    isLoading,
    refetch,
    error,
  } = useOrganizations<Organization>();


  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteOrganization(id),
    onSuccess: () => {
      setOrgToDelete(null);
      refetch();
    },
  });

  const handleView = (id: number) => {
    router.push(`/dashboard/cs/organizations/${id}`);
  };

  const handleDeleteClick = (org: Organization) => {
    setOrgToDelete(org);
  };

  const handleConfirmDelete = () => {
    if (!orgToDelete) return;
    deleteMutation.mutate(orgToDelete.id);
  };

  return (
    <div className="space-y-6 p-6">
      {/* ================= Header ================= */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Organizations</h1>
          <p className="text-sm text-muted-foreground">
            Manage shipper & transporter organizations
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>

          <Button onClick={() => setOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Organization
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Input placeholder="Search by name, email, phone..." />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Organizations</CardTitle>
        </CardHeader>
        <CardContent>
          <OrganizationTable
            data={organizations}
            loading={isLoading}
            onView={handleView}
            onDelete={handleDeleteClick}
          />

          {error && (
            <p className="mt-4 text-sm text-destructive">
              Failed to load organizations
            </p>
          )}
        </CardContent>
      </Card>
      <OrganizationFormModal
        open={open}
        onClose={() => setOpen(false)}
      />

      {orgToDelete && (
        <OrganizationDeleteModal
          open={true}
          organization={orgToDelete}
          loading={deleteMutation.isPending}
          onClose={() => setOrgToDelete(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}

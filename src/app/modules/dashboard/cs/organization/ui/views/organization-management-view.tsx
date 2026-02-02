"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { OrganizationTable } from "../components/organization-table";
import { OrganizationFormModal } from "../components/organization-form-modal";
import { OrganizationDeleteModal } from "../components/organization-delete-modal";

import { useOrganizations, type Organization } from "../../hooks/use-organizations";
import { useDeleteOrganization } from "../../hooks/use-delete-organization";

export default function OrganizationManagementView() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [orgToDelete, setOrgToDelete] = useState<Organization | null>(null);

  const { organizations, isLoading, refetch, error } =
    useOrganizations<Organization>();

  const deleteMutation = useDeleteOrganization();

  const handleView = (id: number) => {
    router.push(`/dashboard/cs/organizations/${id}`);
  };

  const handleDeleteClick = (org: Organization) => {
    setOrgToDelete(org);
    setDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!orgToDelete) return;
    deleteMutation.mutate(orgToDelete.id, {
      onSuccess: () => {
        setDeleteOpen(false);
        setOrgToDelete(null);
      },
    });
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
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

      {/* Filters (UI only for now) */}
      <Card>
        <CardContent className="pt-6">
          <Input placeholder="Search by name, email, phone..." />
        </CardContent>
      </Card>

      {/* Table */}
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

      {/* Create Modal */}
      <OrganizationFormModal open={open} onClose={() => setOpen(false)} />

      {/* Delete Modal */}
      <OrganizationDeleteModal
        open={deleteOpen}
        organization={orgToDelete}
        isDeleting={deleteMutation.isPending}
        onClose={() => {
          setDeleteOpen(false);
          setOrgToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

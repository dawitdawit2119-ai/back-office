"use client";

import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { OrganizationTable } from "../components/organization-table";
import { OrganizationFormModal } from "../components/organization-form-modal";
import { useOrganizations } from "../../hooks/use-organizations";

export default function OrganizationManagementView() {
  const [open, setOpen] = useState(false);
  const { organizations, isLoading, refetch } = useOrganizations();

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

      {/* Filters */}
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
          <OrganizationTable data={organizations} loading={isLoading} />
        </CardContent>
      </Card>

      {/* Modal */}
      <OrganizationFormModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

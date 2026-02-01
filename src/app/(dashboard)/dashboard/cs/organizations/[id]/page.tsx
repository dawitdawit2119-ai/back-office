"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { OrganizationDocuments } from
  "@/app/modules/dashboard/cs/organization/ui/components/organization-documents";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

type Organization = {
  id: number;
  name: string | null;
  type: "shipper" | "transporter" | "backoffice";
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
};

/* -------------------------------------------------------------------------- */
/*                                   Page                                     */
/* -------------------------------------------------------------------------- */

export default function OrganizationDetailPage() {
  const params = useParams();
  const id = Number(params.id);

  const {
    data,
    isLoading,
    error,
  } = useQuery<Organization>({
    queryKey: ["organization", id],
    queryFn: () =>
      apiRequest<Organization>(`/organization/${id}`),
    enabled: Number.isFinite(id),
  });

  if (isLoading) {
    return <div className="p-6">Loading…</div>;
  }

  if (error || !data) {
    return (
      <div className="p-6 text-destructive">
        Failed to load organization
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* ================= Organization Info ================= */}
      <Card>
        <CardHeader>
          <CardTitle>{data.name ?? "Unnamed Organization"}</CardTitle>
        </CardHeader>

        <CardContent className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <b>Type:</b>{" "}
            <span className="capitalize">{data.type}</span>
          </div>
          <div>
            <b>Email:</b> {data.email || "—"}
          </div>
          <div>
            <b>Phone:</b> {data.phone || "—"}
          </div>
        </CardContent>
      </Card>

      {/* ================= Documents ================= */}
      <OrganizationDocuments organizationId={Number(id)} />

    </div>
  );
}

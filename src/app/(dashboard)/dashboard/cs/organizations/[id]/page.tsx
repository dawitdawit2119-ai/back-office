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

import { OrganizationDocuments } from "@/app/modules/dashboard/cs/organization/ui/components/organization-documents";


type Organization = {
  id: number;
  name: string | null;
  type: "shipper" | "transporter" | "backoffice";
  email: string | null;
  phone: string | null;
};


export default function OrganizationDetailPage() {
  const params = useParams();
  const id = Number(params.id);

  const { data, isLoading, isError } = useQuery<Organization>({
    queryKey: ["organization", id],
    queryFn: () => apiRequest(`/organization/${id}`),
    enabled: !!id,
  });

  if (isLoading) return <div className="p-6">Loading…</div>;
  if (isError || !data)
    return <div className="p-6">Failed to load organization</div>;

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {data.name || `Organization #${data.id}`}
          </CardTitle>
        </CardHeader>

        <CardContent className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <b>Type:</b> {data.type}
          </div>
          <div>
            <b>Email:</b> {data.email || "—"}
          </div>
          <div>
            <b>Phone:</b> {data.phone || "—"}
          </div>
        </CardContent>
      </Card>

      {/* CS DOCUMENTS */}
      <OrganizationDocuments organizationId={id} />
    </div>
  );
}

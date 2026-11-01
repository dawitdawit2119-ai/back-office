import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

export type OrganizationType =
  | "shipper"
  | "transporter"
  | "backoffice"
  | "clearing_agent";

export type Organization = {
  id: number;
  name: string | null;
  type: OrganizationType;
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
  deleted?: boolean;
};

export interface OrganizationListResponse<T> {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: T[];
}

/* -------------------------------------------------------------------------- */
/*                                   Hook                                     */
/* -------------------------------------------------------------------------- */

export function useOrganizations<T = Organization>() {
  const query = useQuery<OrganizationListResponse<T>>({
    queryKey: ["organizations"],
    queryFn: () =>
      apiRequest<OrganizationListResponse<T>>(
        "/organization/?page=1&per_page=100",
      ),
  });

  return {
    organizations: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    refetch: query.refetch,
    error: query.error,
  };
}

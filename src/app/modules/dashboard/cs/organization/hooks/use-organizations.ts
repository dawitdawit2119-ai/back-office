import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";

export interface OrganizationListResponse<T> {
  status: boolean;
  message: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: T[];
}

export function useOrganizations<T>() {
  const query = useQuery<OrganizationListResponse<T>>({
    queryKey: ["organizations"],
    queryFn: () =>
      apiRequest<OrganizationListResponse<T>>(
        "/organization/?page=1&per_page=20",
      ),
  });

  return {
    organizations: query.data?.items ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
    error: query.error,
  };
}

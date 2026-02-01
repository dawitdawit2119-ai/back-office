import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useOrganizations(page = 1, perPage = 20) {
  const query = useQuery({
    queryKey: ["organizations", page, perPage],
    queryFn: () =>
      api.getOrganizations({
        page,
        per_page: perPage,
      }),
  });

  return {
    organizations: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    refetch: query.refetch,
    error: query.error,
  };
}

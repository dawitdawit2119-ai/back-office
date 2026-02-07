import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getUsers } from "../server/queries";

export function useUsers(params?: {
  page?: number;
  per_page?: number;
  organization_id?: number;
  user_type?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: ["users", params],
    queryFn: () => getUsers(params),
    placeholderData: keepPreviousData,
  });
}

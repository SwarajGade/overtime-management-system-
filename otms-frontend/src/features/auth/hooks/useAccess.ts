import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../../services/apiClient";
import { useAuth } from "./useAuth";
import type { AccessSnapshot } from "../types/access.types";

export function useAccess() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["access", user?.id],
    enabled: !!user && !user.passwordChangeRequired,
    queryFn: async ({ signal }) => (await apiClient.get<AccessSnapshot>("/auth/access", { signal })).data,
    staleTime: 0,
    refetchInterval: 30_000,
  });
}

import { useQuery } from "@tanstack/react-query";
import { authApi } from "../api/authApi";

export function useUsernames() {
  return useQuery({
    queryKey: ["auth", "usernames"],
    queryFn: authApi.getUsernames,
    staleTime: 60_000,
    retry: 1,
  });
}
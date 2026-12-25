import { useQuery } from "@tanstack/react-query";
import { overtimeCalculationApi } from "../api/overtimeCalculationApi";
export function useOvertimeCalculationDetails(id: number | null) {
  return useQuery({
    queryKey: ["overtime-calculation", "details", id],
    queryFn: ({ signal }) => overtimeCalculationApi.details(id!, signal),
    enabled: id !== null,
    refetchInterval: 10000,
  });
}

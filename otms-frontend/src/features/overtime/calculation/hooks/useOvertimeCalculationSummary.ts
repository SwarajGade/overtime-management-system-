import { useQuery } from "@tanstack/react-query";
import { overtimeCalculationApi } from "../api/overtimeCalculationApi";
import type { OvertimeCalculationSummaryFilters } from "../types/overtimeCalculation.types";
export function useOvertimeCalculationSummary(
  filters: OvertimeCalculationSummaryFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ["overtime-calculation", "summary", filters],
    queryFn: ({ signal }) => overtimeCalculationApi.summary(filters, signal),
    enabled,
    refetchInterval: 10000,
  });
}

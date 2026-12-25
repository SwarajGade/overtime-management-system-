import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { overtimeCalculationApi } from "../api/overtimeCalculationApi";

import type { OvertimeCalculationFilters } from "../types/overtimeCalculation.types";

export function useOvertimeCalculations(
  filters: OvertimeCalculationFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ["overtime-calculation", "list", filters],

    queryFn: ({ signal }) => overtimeCalculationApi.list(filters, signal),

    enabled,

    placeholderData: keepPreviousData,

    staleTime: 5_000,

    refetchInterval: 10_000,

    refetchIntervalInBackground: false,
  });
}

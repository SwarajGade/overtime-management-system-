import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { overtimeCalculationApi } from "../api/overtimeCalculationApi";

import type { OvertimeCalculationJobFilters } from "../types/overtimeCalculation.types";

export function useOvertimeCalculationJobs(
  filters: OvertimeCalculationJobFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: ["overtime-calculation", "jobs", filters],

    queryFn: ({ signal }) => overtimeCalculationApi.jobs(filters, signal),

    enabled,

    placeholderData: keepPreviousData,

    staleTime: 5_000,

    refetchInterval: 10_000,

    refetchIntervalInBackground: false,
  });
}

import { useQuery } from "@tanstack/react-query";
import { performanceSummaryApi } from "../api/performanceSummaryApi";
import type { PerformanceSummaryFilters } from "../types/performanceSummary.types";
import { performanceQueryOptions, usePerformanceAccess } from "./usePerformanceAccess";
export function usePerformanceSummary(filters: PerformanceSummaryFilters, page = 0, size = 25, enabled = true) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "summary", filters, page, size],
    enabled: enabled && access.summary, queryFn: ({ signal }) => performanceSummaryApi.get(filters, page, size, signal) });
}

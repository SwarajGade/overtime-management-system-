import { useQuery } from "@tanstack/react-query";
import { departmentPerformanceApi } from "../api/departmentPerformanceApi";
import type { PerformanceSummaryFilters } from "../types/performanceSummary.types";
import { performanceQueryOptions, usePerformanceAccess } from "./usePerformanceAccess";
export function useDepartmentPerformance(filters: PerformanceSummaryFilters) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "departments", filters],
    enabled: access.summary, queryFn: ({ signal }) => departmentPerformanceApi.list(filters, signal) });
}

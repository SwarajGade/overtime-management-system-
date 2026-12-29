import { useQuery } from "@tanstack/react-query";
import { performanceCriteriaApi } from "../api/performanceCriteriaApi";
import { performanceQueryOptions, usePerformanceAccess } from "./usePerformanceAccess";
export function usePerformanceCriteria(enabled = true) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "criteria"],
    enabled: enabled && access.employee, queryFn: ({ signal }) => performanceCriteriaApi.list(signal) });
}
export function useManagedCriteria(search: string, active: boolean | null, page: number, size: number) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "criteria-management", search, active, page, size],
    enabled: access.criteria, queryFn: ({ signal }) => performanceCriteriaApi.manage(search, active, page, size, signal) });
}

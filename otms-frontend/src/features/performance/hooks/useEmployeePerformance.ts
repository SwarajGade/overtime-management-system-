import { useQuery } from "@tanstack/react-query";
import { employeePerformanceApi } from "../api/employeePerformanceApi";
import type { PerformanceSummaryFilters } from "../types/performanceSummary.types";
import { performanceQueryOptions, usePerformanceAccess } from "./usePerformanceAccess";
const validId = (id: number) => Number.isSafeInteger(id) && id > 0;
export function useEmployeePerformance(filters: PerformanceSummaryFilters, search = "", status = "", page = 0, size = 25, enabled = true) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "employees", filters, search, status, page, size],
    enabled: enabled && access.employee, queryFn: ({ signal }) => employeePerformanceApi.list(filters, search, status, page, size, signal) });
}
export function useEmployeePerformanceRecord(id: number, enabled = true) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "report", id],
    enabled: enabled && access.employee && validId(id), queryFn: ({ signal }) => employeePerformanceApi.report(id, signal) });
}
export function useEvaluation(id: number, enabled = true) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "evaluation", id],
    enabled: enabled && access.editor && validId(id), queryFn: ({ signal }) => employeePerformanceApi.evaluation(id, signal) });
}
export function useCandidates(search: string, departmentId: number | null, page: number, enabled = true) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "candidates", search, departmentId, page],
    enabled: enabled && access.create, queryFn: ({ signal }) => employeePerformanceApi.candidates(search, departmentId, page, 25, signal) });
}
export function usePendingEvaluations(filters: PerformanceSummaryFilters, search: string, page: number, size: number, enabled = true) {
  const access = usePerformanceAccess();
  return useQuery({ ...performanceQueryOptions, queryKey: [...access.key, "pending", filters, search, page, size],
    enabled: enabled && access.review, queryFn: ({ signal }) => employeePerformanceApi.pending(filters, search, page, size, signal) });
}

import { usePerformancePreviewState } from "./usePerformanceMutations";
import { filterRecords, employeeSummary } from "../utils/performanceUtils";
import type { PerformanceSummaryFilters } from "../types/performanceSummary.types";

export function useEmployeePerformance(filters: PerformanceSummaryFilters) {
  const { records } = usePerformancePreviewState();
  return filterRecords(records, filters).map(employeeSummary);
}

export function useEmployeePerformanceRecord(id: number) {
  const { records } = usePerformancePreviewState();
  return records.find((record) => record.id === id);
}

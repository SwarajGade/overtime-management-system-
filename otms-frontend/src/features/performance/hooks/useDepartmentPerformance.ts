import { usePerformanceSummary } from "./usePerformanceSummary";
import type { PerformanceSummaryFilters } from "../types/performanceSummary.types";

export function useDepartmentPerformance(filters: PerformanceSummaryFilters) {
  const { departmentRows, rows } = usePerformanceSummary(filters);
  return departmentRows.map((department) => ({
    ...department,
    employees: rows.filter((row) => row.departmentName === department.departmentName),
  }));
}

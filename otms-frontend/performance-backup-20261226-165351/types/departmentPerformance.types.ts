import type { DepartmentPerformanceSummary, EmployeePerformanceSummary } from "./performanceSummary.types";

export interface DepartmentPerformanceDetail extends DepartmentPerformanceSummary {
  employees: EmployeePerformanceSummary[];
}

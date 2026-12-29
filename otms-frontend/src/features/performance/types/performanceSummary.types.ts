import type { PageResponse } from "../../../types/api.types";
export interface PerformanceSummaryFilters { month: number; year: number; departmentId: number | null }
export interface PerformanceDepartmentOption { id: number; name: string }
export interface PerformanceSummary {
  totalEmployees: number; evaluatedEmployees: number; pendingEvaluations: number;
  averagePercentage: number | null; highestPercentage: number | null; approvedRecords: number;
}
export interface DepartmentPerformanceSummary {
  id: number; departmentName: string; totalEmployees: number; evaluatedEmployees: number;
  pendingEvaluations: number; averagePercentage: number | null;
}
export interface EmployeePerformanceSummary {
  id: number; employeeId: number; employeeCode: string; employeeName: string;
  departmentId: number | null; departmentName: string; totalMarks: number; scoredMarks: number;
  percentage: number; grade: string | null; status: string;
}
export interface CriteriaAggregate {
  criteriaId: number; name: string; maximumMarks: number; scoredMarks: number;
  percentage: number | null; scoreCount: number;
}
export interface Distribution { label: string; count: number }
export interface PerformanceSummaryResponse {
  summary: PerformanceSummary; departmentRows: DepartmentPerformanceSummary[];
  departmentOptions: PerformanceDepartmentOption[]; employeePage: PageResponse<EmployeePerformanceSummary>;
  criteriaPerformance: CriteriaAggregate[]; statusDistribution: Distribution[];
  gradeDistribution: Distribution[]; populationBasis: string;
}

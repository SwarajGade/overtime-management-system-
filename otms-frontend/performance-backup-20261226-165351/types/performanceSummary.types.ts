export interface PerformanceSummaryFilters {
  month: number;
  year: number;
  departmentId: number | null;
}

export interface PerformanceDepartmentOption {
  id: number;
  name: string;
}

export interface PerformanceSummary {
  totalEmployees: number;
  evaluatedEmployees: number;
  pendingEvaluations: number;
  averagePercentage: number;
  highestPercentage: number;
  approvedRecords: number;
}

export interface DepartmentPerformanceSummary {
  id: number;
  departmentName: string;
  totalEmployees: number;
  evaluatedEmployees: number;
  pendingEvaluations: number;
  averagePercentage: number;
}

export interface EmployeePerformanceSummary {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  totalMarks: number;
  scoredMarks: number;
  percentage: number;
  grade: string | null;
  status: string;
}

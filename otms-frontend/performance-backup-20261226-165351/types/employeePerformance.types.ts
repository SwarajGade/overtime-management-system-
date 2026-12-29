export interface PerformanceEmployee {
  id: number;
  code: string;
  name: string;
  departmentId: number;
  departmentName: string;
}

export interface PerformanceScore {
  criteriaId: number;
  name: string;
  unit: string;
  normValue: number | null;
  achievedValue: number | null;
  marks: number;
  scoredMarks: number;
  remarks: string;
}

export interface PerformanceApproval {
  role: string;
  action: string;
  approverName: string | null;
  remarks: string;
  actionAt: string | null;
}

export interface EmployeePerformanceRecord {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentId: number;
  departmentName: string;
  month: number;
  year: number;
  quarter: string;
  scores: PerformanceScore[];
  grade: string | null;
  remarks: string;
  status: string;
  approvals: PerformanceApproval[];
}

import type { EmployeePerformanceSummary } from "./performanceSummary.types";
export interface PerformanceEmployee { id: number; employeeCode: string; employeeName: string; departmentId: number; departmentName: string }
export interface SavedScore { criteriaId: number; normValue: number | null; marks: number; achievedValue: number | null; scoredMarks: number; remarks: string | null }
export interface PerformanceScore extends SavedScore { name: string; unit: string | null }
export interface PerformanceApproval { id: number; approverId: number; approverName: string; action: string; remarks: string | null; actionAt: string }
export interface EmployeePerformanceRecord extends EmployeePerformanceSummary {
  month: number; year: number; quarter: string | null; scores: PerformanceScore[];
  remarks: string | null; approvals: PerformanceApproval[];
}
export interface Evaluation { id: number; employeeId: number; departmentId: number; month: number; year: number; revision: number | null; status: string; remarks: string | null; totalMarks: number; scoredMarks: number; percentage: number; scores: SavedScore[] }
export interface ScoreInput { criteriaId: number; achievedValue: number | null; scoredMarks: number; remarks: string | null }
export interface CreateEvaluationRequest { employeeId: number; month: number; year: number; remarks: string | null; scores: ScoreInput[] }
export interface UpdateEvaluationRequest { expectedRevision: number; remarks: string | null; scores: ScoreInput[] }
export interface PendingEvaluation extends Omit<EmployeePerformanceSummary, "grade" | "status"> {
  month: number; year: number; createdBy: number; createdByName: string; revision: number; submittedAt: string;
}
export interface DecisionRequest { expectedRevision: number; remarks: string | null }
export interface DecisionResponse { id: number; status: string; revision: number; action: string; actorId: number; remarks: string | null; actionAt: string }

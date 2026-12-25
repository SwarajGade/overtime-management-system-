export type OvertimeCalculationStatus =
  | "PENDING_ATTENDANCE"
  | "PENDING_VERIFICATION"
  | "PENDING_SALARY"
  | "CALCULATED"
  | "FAILED"
  | "CANCELLED"
  | "LOCKED";
export type OvertimeCalculationJobStatus =
  "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
export type OvertimeCalculationTriggerSource =
  | "ATTENDANCE_IMPORT"
  | "ATTENDANCE_UPDATE"
  | "OT_APPROVAL"
  | "OT_UPDATE"
  | "OT_CANCELLATION"
  | "SALARY_UPDATE"
  | "MANUAL_RECALCULATION"
  | "HISTORICAL_BACKFILL";
export interface OvertimeCalculationResponse {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentId: number;
  departmentName: string;
  overtimeRequestId: number;
  overtimeRequestItemId: number;
  attendanceId: number | null;
  workDate: string;
  approvedOtStart: string;
  approvedOtEnd: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  approvedOtMinutes: number;
  completedOtMinutes: number | null;
  payableOtMinutes: number | null;
  monthlySalary: number | null;
  monthlyWorkingHours: number;
  hourlyRate: number | null;
  otAmount: number | null;
  status: OvertimeCalculationStatus;
  jobStatus: OvertimeCalculationJobStatus | null;
  calculationReason: string | null;
  calculationCurrent: boolean;
  calculatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface OvertimeCalculationSummaryResponse {
  totalRecords: number;
  totalEmployees: number;
  calculatedRecords: number;
  pendingAttendance: number;
  pendingVerification: number;
  pendingSalary: number;
  failedRecords: number;
  cancelledRecords: number;
  lockedRecords: number;
  pendingRecalculation: number;
  totalApprovedMinutes: number;
  totalCompletedMinutes: number;
  totalPayableMinutes: number;
  totalOvertimeAmount: number;
}
export interface OvertimeCalculationJobResponse {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentId: number;
  departmentName: string;
  workDate: string;
  status: OvertimeCalculationJobStatus;
  triggerSource: OvertimeCalculationTriggerSource;
  retryCount: number;
  maxRetries: number;
  jobVersion: number;
  nextRetryAt: string;
  lockedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface OvertimeCalculationBaseFilters {
  employeeId?: number;
  departmentId?: number;
  search?: string;
  fromDate?: string;
  toDate?: string;
}
export interface OvertimeCalculationSummaryFilters extends OvertimeCalculationBaseFilters {
  status?: OvertimeCalculationStatus;
}
export interface OvertimeCalculationFilters extends OvertimeCalculationSummaryFilters {
  page?: number;
  size?: number;
}
export interface OvertimeCalculationJobFilters extends OvertimeCalculationBaseFilters {
  status?: OvertimeCalculationJobStatus;
  page?: number;
  size?: number;
}
export interface OvertimeCalculationBackfillRequest {
  fromDate: string;
  toDate: string;
}
export interface OvertimeCalculationBackfillResponse extends OvertimeCalculationBackfillRequest {
  eligibleEmployeeDays: number;
  queuedJobs: number;
  existingJobs: number;
}
export interface OvertimeRecalculationRequest {
  employeeId: number;
  workDate: string;
}
